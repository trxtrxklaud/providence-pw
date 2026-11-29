import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import {
  useVisibilityPolling,
  canPollInBackground,
  formatSyncTimestamp,
  isNetworkOfflineError,
} from '../../lib/networkState';
import { saveDraft, loadDraft, clearDraft } from '../../lib/offlineStorage';
import { isRequestCanceledError } from '../../lib/requestCache';
import {
  isBrowserOnline as checkBrowserOnline,
  isOfflineActionError as checkOfflineActionError,
} from '../../lib/networkState';
import {
  SYNC_STATUS_LABELS,
  OFFLINE_SYNC_COMPLETED_EVENT,
  enqueueOfflineOperation,
  generateClientOperationId,
  listSyncOperationsForCurrentUser,
  updateQueuedHomeworkCreate,
  useSyncQueue,
  type OfflineSyncItem,
} from '../../lib/offlineSyncQueue';
import { OfflineSyncStatusCard } from '../../components/teacher/OfflineSyncStatusCard';
import { 
  Users, 
  BookOpen, 
  Trophy, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Send, 
  AlertCircle, 
  RefreshCw,
  Calendar,
  Sparkles,
  MessageSquare,
  Camera,
  Check,
  FileSpreadsheet,
  FileText,
  Download,
  RotateCcw,
  Lock,
  Save,
} from 'lucide-react';
import {
  teacherAPI,
  type TeacherSection,
  type SectionStudent,
  type SectionCaptureItem,
  type AttendanceEntry,
  type WorkflowResultRecord,
} from '../../services/teacherApi';
import {
  buildGradeExportDataset,
  exportToCSV,
  formatGradeStatus,
  GRADE_TERM_LABELS,
} from '../../utils/exportUtils';
import SectionCaptureModal from '@/components/teacher/SectionCaptureModal';
import { formatBytes } from '@/utils/imageCompression';
import EmptyState from '../../components/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';

const SECTION_REQUEST_TIMEOUT_MS = 10_000;

type SectionLoadErrorInfo = {
  title: string;
  message: string;
};

export default function TeacherDashboardPage() {
  const { user } = useAuthStore();
  const isOffline = useAppStore((s) => s.isOffline);
  const isFemale = user?.gender === 'female' || (user as any)?.role === 'teacher_female';

  const [sections, setSections] = useState<TeacherSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<TeacherSection | null>(null);
  const [students, setStudents] = useState<SectionStudent[]>([]);
  const [rosterSectionId, setRosterSectionId] = useState<number | null>(null);
  const [loadingSections, setLoadingSections] = useState(true);
  const [sectionsError, setSectionsError] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [rosterError, setRosterError] = useState(false);
  const [rosterErrorInfo, setRosterErrorInfo] = useState<SectionLoadErrorInfo | null>(null);
  const [rosterAttempt, setRosterAttempt] = useState(0);
  const [pendingSectionSwitch, setPendingSectionSwitch] = useState<{
    section: TeacherSection;
    items: string[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'attendance' | 'grades' | 'homework'>('attendance');
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const totalStudents = sections.reduce((acc, s) => acc + (s.students_count || 0), 0);

  // --- ATTENDANCE STATE ---
  const [attendanceDate, setAttendanceDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [attendanceState, setAttendanceState] = useState<Record<number, 'present' | 'absent' | 'late' | 'excused'>>({});
  const [notesState, setNotesState] = useState<Record<number, string>>({});
  const [dirtyEnrollments, setDirtyEnrollments] = useState<Set<number>>(new Set());
  const attendanceStateRef = useRef<Record<number, 'present' | 'absent' | 'late' | 'excused'>>({});
  const notesStateRef = useRef<Record<number, string>>({});
  const dirtyEnrollmentsRef = useRef<Set<number>>(new Set());
  const [attendanceLocalDraftAt, setAttendanceLocalDraftAt] = useState<number | null>(null);
  const serverAttendanceRef = useRef<Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }>>({});
  const [conflictNotice, setConflictNotice] = useState<{
    message: string;
    incoming: Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }>;
  } | null>(null);
  // معرّفات مستقلة لكل طلب لمنع تداخل سباقات الشبكة بين القوائم والحضور والواجبات والصور
  const rosterSeqRef = useRef<number>(0);
  const attendanceSeqRef = useRef<number>(0);
  const homeworkSeqRef = useRef<number>(0);
  const capturesSeqRef = useRef<number>(0);
  const rosterAbortRef = useRef<AbortController | null>(null);
  const attendanceAbortRef = useRef<AbortController | null>(null);
  const gradesAbortRef = useRef<AbortController | null>(null);
  const homeworkAbortRef = useRef<AbortController | null>(null);
  const capturesAbortRef = useRef<AbortController | null>(null);
  const activeSectionIdRef = useRef<number | null>(null);
  const prevSectionIdRef = useRef<number | null>(null);
  const [isRecordedDay, setIsRecordedDay] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [attendanceAttempt, setAttendanceAttempt] = useState(0);
  const [savingAttendance, setSavingAttendance] = useState(false);

  // --- GRADES STATE ---
  const [subject, setSubject] = useState('');
  const [term, setTerm] = useState('t1');
  const [scoresState, setScoresState] = useState<Record<number, string>>({});
  const scoresStateRef = useRef<Record<number, string>>({});
  const [gradeLocalDraftAt, setGradeLocalDraftAt] = useState<number | null>(null);
  const [assignedSubjects, setAssignedSubjects] = useState<string[]>([]);
  const [gradesWorkflowEnabled, setGradesWorkflowEnabled] = useState<boolean>(true);
  const [loadingGrades, setLoadingGrades] = useState<boolean>(false);
  const [gradesError, setGradesError] = useState<string | null>(null);
  const [savingGrades, setSavingGrades] = useState<boolean>(false);
  const [submittingGrades, setSubmittingGrades] = useState<boolean>(false);
  const [resultsByEnrollment, setResultsByEnrollment] = useState<Record<number, WorkflowResultRecord>>({});
  const [gradeConflictBanner, setGradeConflictBanner] = useState<string | null>(null);

  // --- HOMEWORK & ANNOUNCEMENT STATE ---
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);
  const [homeworkList, setHomeworkList] = useState<any[]>([]);
  const [homeworkLoading, setHomeworkLoading] = useState(false);
  const [homeworkError, setHomeworkError] = useState<string | null>(null);
  const [editingHomeworkId, setEditingHomeworkId] = useState<number | null>(null);
  const [editingLocalOpId, setEditingLocalOpId] = useState<string | null>(null);

  const { items: allSyncItems } = useSyncQueue();

  // --- SECTION CAPTURES STATE (تصوير الواجب/السبورة) ---
  const [sectionCaptures, setSectionCaptures] = useState<SectionCaptureItem[]>([]);
  const [loadingCaptures, setLoadingCaptures] = useState(false);
  const [isCaptureModalOpen, setIsCaptureModalOpen] = useState(false);
  const [previewCapture, setPreviewCapture] = useState<SectionCaptureItem | null>(null);

  const selectedSectionId = selectedSection?.id ?? null;
  const attDraftKey = selectedSectionId
    ? `teacher:attendance:${selectedSectionId}:${attendanceDate}`
    : null;
  const gradeDraftKey =
    selectedSectionId && subject.trim()
      ? `teacher:grades:${selectedSectionId}:${subject.trim()}:${term}`
      : null;

  const persistAttendanceDraft = useCallback(
    (
      nextAtt: Record<number, 'present' | 'absent' | 'late' | 'excused'>,
      nextNotes: Record<number, string>,
      nextDirty: Set<number>
    ) => {
      if (!attDraftKey) return;
      if (nextDirty.size === 0) {
        setAttendanceLocalDraftAt(null);
        void clearDraft(attDraftKey);
        return;
      }
      const now = Date.now();
      setAttendanceLocalDraftAt(now);
      void saveDraft(
        attDraftKey,
        {
          attendanceState: nextAtt,
          notesState: nextNotes,
          dirtyIds: Array.from(nextDirty),
        },
        `مسودة حضور يوم ${attendanceDate}`
      );
    },
    [attDraftKey, attendanceDate]
  );

  const abortAllSectionRequests = useCallback(() => {
    rosterAbortRef.current?.abort();
    rosterAbortRef.current = null;
    attendanceAbortRef.current?.abort();
    attendanceAbortRef.current = null;
    gradesAbortRef.current?.abort();
    gradesAbortRef.current = null;
    homeworkAbortRef.current?.abort();
    homeworkAbortRef.current = null;
    capturesAbortRef.current?.abort();
    capturesAbortRef.current = null;
    rosterSeqRef.current++;
    attendanceSeqRef.current++;
    gradesSeqRef.current++;
    homeworkSeqRef.current++;
    capturesSeqRef.current++;
  }, []);

  const resetSectionScopedState = useCallback(
    (nextSectionId: number | null) => {
      abortAllSectionRequests();

      // تصفير بيانات القسم السابق فوراً قبل جلب بيانات القسم الجديد لمنع اختلاط المعطيات أو بقاء شاشة التحميل
      setStudents([]);
      setRosterSectionId(null);
      setRosterError(false);
      setRosterErrorInfo(null);
      setPendingSectionSwitch(null);
      setLoadingStudents(Boolean(nextSectionId));

      attendanceStateRef.current = {};
      notesStateRef.current = {};
      dirtyEnrollmentsRef.current = new Set();
      serverAttendanceRef.current = {};
      setAttendanceState({});
      setNotesState({});
      setDirtyEnrollments(new Set());
      setIsRecordedDay(false);
      setConflictNotice(null);
      setAttendanceLocalDraftAt(null);
      setAttendanceLoading(false);
      setAttendanceError(null);

      setSubject('');
      setAssignedSubjects([]);
      setResultsByEnrollment({});
      scoresStateRef.current = {};
      setScoresState({});
      setGradeLocalDraftAt(null);
      setGradeConflictBanner(null);
      setGradesError(null);
      setLoadingGrades(false);

      setHomeworkList([]);
      setHomeworkLoading(false);
      setHomeworkError(null);
      setEditingHomeworkId(null);
      setEditingLocalOpId(null);
      setAnnouncementTitle('');
      setAnnouncementBody('');

      setSectionCaptures([]);
      setLoadingCaptures(false);
      setFeedbackMessage(null);
    },
    [abortAllSectionRequests]
  );

  const getUnsavedSectionItems = useCallback((): string[] => {
    const items: string[] = [];

    if (dirtyEnrollments.size > 0) {
      items.push('تعديلات الحضور والغياب غير المحفوظة');
    }

    const hasUnsavedGradeInput =
      gradeLocalDraftAt !== null ||
      students.some((st) => {
        const existing = resultsByEnrollment[st.enrollment_id];
        const isLocked = existing && existing.status !== 'draft' && existing.status !== 'returned';
        if (isLocked) return false;
        const currentVal = (scoresState[st.enrollment_id] ?? '').trim();
        const savedVal = existing ? String(existing.score) : '';
        return currentVal !== savedVal;
      });
    if (hasUnsavedGradeInput) {
      items.push('أعداد مدخلة لم تُحفظ في المنظومة بعد');
    }

    if (
      announcementTitle.trim() !== '' ||
      announcementBody.trim() !== '' ||
      editingHomeworkId !== null ||
      editingLocalOpId !== null
    ) {
      items.push('نص واجب أو تنبيه لم يُرسل أو يُحفظ بعد');
    }

    return items;
  }, [
    dirtyEnrollments,
    gradeLocalDraftAt,
    students,
    resultsByEnrollment,
    scoresState,
    announcementTitle,
    announcementBody,
    editingHomeworkId,
    editingLocalOpId,
  ]);

  const performSectionSwitch = useCallback(
    (sec: TeacherSection) => {
      setPendingSectionSwitch(null);
      activeSectionIdRef.current = sec.id;
      prevSectionIdRef.current = sec.id;
      resetSectionScopedState(sec.id);
      setSelectedSection(sec);
    },
    [resetSectionScopedState]
  );

  const handleSelectSection = useCallback(
    (sec: TeacherSection) => {
      if (sec.id === selectedSectionId) return;
      const unsavedItems = getUnsavedSectionItems();
      if (unsavedItems.length > 0) {
        setPendingSectionSwitch({ section: sec, items: unsavedItems });
        return;
      }
      performSectionSwitch(sec);
    },
    [selectedSectionId, getUnsavedSectionItems, performSectionSwitch]
  );

  const cancelSectionSwitch = useCallback(() => {
    setPendingSectionSwitch(null);
  }, []);

  const confirmSectionSwitch = useCallback(() => {
    if (!pendingSectionSwitch) return;
    if (attDraftKey) {
      void clearDraft(attDraftKey);
    }
    if (gradeDraftKey) {
      void clearDraft(gradeDraftKey);
    }
    performSectionSwitch(pendingSectionSwitch.section);
  }, [pendingSectionSwitch, attDraftKey, gradeDraftKey, performSectionSwitch]);

  // ضمان تصفير الحالة وإلغاء الطلبات السابقة حتى لو تغير القسم تلقائياً بعد تحديث القائمة
  useEffect(() => {
    activeSectionIdRef.current = selectedSectionId;
    if (prevSectionIdRef.current === selectedSectionId) return;
    prevSectionIdRef.current = selectedSectionId;
    resetSectionScopedState(selectedSectionId);
  }, [selectedSectionId, resetSectionScopedState]);

  // 1. Fetch Teacher Sections with Reference Stability & 20s Polling
  const fetchSections = useCallback(async (silent = false) => {
    if (!silent) setLoadingSections(true);
    try {
      const data = await teacherAPI.getSections();
      setSections(data);
      setSectionsError(false);
      setSelectedSection((prev) => {
        if (!prev && data.length > 0) return data[0];
        if (prev) {
          const match = data.find((s) => s.id === prev.id);
          // الحفاظ على نفس مرجع الكائن إن لم تتغير هويته وبياناته لمنع إعادة رندر المكونات
          if (
            match &&
            match.id === prev.id &&
            match.name === prev.name &&
            match.students_count === prev.students_count
          ) {
            return prev;
          }
          return match || (data.length > 0 ? data[0] : null);
        }
        return null;
      });
    } catch (err: any) {
      console.error('Failed to fetch teacher sections:', err);
      if (!silent) {
        setSectionsError(true);
      }
    } finally {
      if (!silent) setLoadingSections(false);
    }
  }, []);

  // 2. تحديث الحضور في الخلفية بصمت دون وميض ودون استبدال تعديلات المستخدم غير المحفوظة
  const revalidateAttendanceSilently = useCallback(async () => {
    if (!selectedSectionId || rosterSectionId !== selectedSectionId || students.length === 0 || !canPollInBackground()) {
      return;
    }
    const sectionSnapshotId = selectedSectionId;
    const dateSnapshot = attendanceDate;
    try {
      const att = await teacherAPI.getAttendance(sectionSnapshotId, dateSnapshot);
      if (!att?.records || activeSectionIdRef.current !== sectionSnapshotId) return;

      setIsRecordedDay(Boolean(att.is_recorded));

      const incomingServerMap: Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }> = {};
      students.forEach((st) => {
        const rec = att.records?.[st.enrollment_id];
        incomingServerMap[st.enrollment_id] = {
          status: rec ? rec.status : 'present',
          note: rec?.note || '',
        };
      });

      // التحقق مما إذا كان هناك تعارض مع مدخلات محلية معلقة
      setDirtyEnrollments((currentDirty) => {
        let hasConflict = false;

        if (currentDirty.size > 0) {
          for (const id of currentDirty) {
            const prevServer = serverAttendanceRef.current[id];
            const newServer = incomingServerMap[id];
            if (
              prevServer &&
              newServer &&
              (prevServer.status !== newServer.status || prevServer.note !== newServer.note)
            ) {
              hasConflict = true;
              break;
            }
          }
        }

        if (hasConflict) {
          // عدم مسح مدخلات المستخدم؛ عرض إشعار تعارض صريح بالخيارات
          setConflictNotice({
            message: 'توجد بيانات حضور أحدث مسجلة على الخادم لهذا القسم أثناء إدخالك.',
            incoming: incomingServerMap,
          });
        } else {
          // تحديث التلاميذ الذين لم يمسهم المستخدم فقط بصمت
          setAttendanceState((prevAtt) => {
            const updated = { ...prevAtt };
            students.forEach((st) => {
              if (!currentDirty.has(st.enrollment_id)) {
                const rec = incomingServerMap[st.enrollment_id];
                if (rec) updated[st.enrollment_id] = rec.status;
              }
            });
            attendanceStateRef.current = updated;
            return updated;
          });

          setNotesState((prevNotes) => {
            const updated = { ...prevNotes };
            students.forEach((st) => {
              if (!currentDirty.has(st.enrollment_id)) {
                const rec = incomingServerMap[st.enrollment_id];
                if (rec) updated[st.enrollment_id] = rec.note || '';
              }
            });
            notesStateRef.current = updated;
            return updated;
          });

          serverAttendanceRef.current = {
            ...serverAttendanceRef.current,
            ...incomingServerMap,
          };
        }

        return currentDirty;
      });
    } catch (err) {
      // التجاهل الصامت لأخطاء التحقق الخلفي
    }
  }, [selectedSectionId, rosterSectionId, attendanceDate, students]);

  useEffect(() => {
    void fetchSections(false);
  }, [fetchSections]);

  useVisibilityPolling(() => {
    void fetchSections(true);
    void revalidateAttendanceSilently();
  }, 20_000);

  // 3. جلب قائمة التلاميذ عند تغيير معرف القسم الفعلي (بعداد مستقل وإلغاء فعلي للطلب السابق)
  useEffect(() => {
    if (!selectedSectionId) {
      rosterAbortRef.current?.abort();
      rosterAbortRef.current = null;
      setStudents([]);
      setRosterSectionId(null);
      setRosterError(false);
      setRosterErrorInfo(null);
      setLoadingStudents(false);
      return;
    }

    rosterAbortRef.current?.abort();
    const controller = new AbortController();
    rosterAbortRef.current = controller;
    const seq = ++rosterSeqRef.current;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SECTION_REQUEST_TIMEOUT_MS);

    setLoadingStudents(true);
    setRosterError(false);
    setRosterErrorInfo(null);
    setStudents([]);
    setRosterSectionId(null);

    teacherAPI
      .getSectionStudents(selectedSectionId, { signal: controller.signal, forceRefresh: true })
      .then((roster) => {
        window.clearTimeout(timeoutId);
        if (timedOut || controller.signal.aborted || seq !== rosterSeqRef.current) return;
        setStudents(roster);
        setRosterSectionId(selectedSectionId);
        setRosterError(false);
        setRosterErrorInfo(null);
        scoresStateRef.current = {};
        setScoresState({});
      })
      .catch((err: any) => {
        window.clearTimeout(timeoutId);
        const isTimeout = timedOut || err?.code === 'ECONNABORTED';
        if (
          seq !== rosterSeqRef.current ||
          (!isTimeout && (controller.signal.aborted || isRequestCanceledError(err)))
        ) {
          return;
        }
        console.error('Failed to fetch section roster:', err);
        setStudents([]);
        setRosterSectionId(null);
        if (isTimeout) {
          setRosterErrorInfo({
            title: 'انتهت مهلة تحميل قائمة التلاميذ',
            message: 'استغرق جلب بيانات هذا القسم وقتاً أطول من المعتاد. تحقق من الاتصال وأعد المحاولة.',
          });
        } else if (
          !checkBrowserOnline() ||
          useAppStore.getState().isOffline ||
          isNetworkOfflineError(err)
        ) {
          setRosterErrorInfo({
            title: 'لا توجد نسخة محفوظة لهذا القسم أوفلاين',
            message:
              'أنت غير متصل بالإنترنت حالياً ولم يتم فتح هذا القسم مسبقاً لحفظ قائمة تلاميذه محلياً. عند عودة الاتصال اضغط إعادة المحاولة.',
          });
        } else {
          setRosterErrorInfo({
            title: 'تعذر جلب قائمة تلاميذ هذا القسم',
            message:
              err?.response?.data?.message ||
              'تعذر تحميل قائمة التلاميذ من الخادم. تحقق من اتصالك وأعد المحاولة.',
          });
        }
        setRosterError(true);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (rosterAbortRef.current === controller) {
          rosterAbortRef.current = null;
        }
        if ((timedOut || !controller.signal.aborted) && seq === rosterSeqRef.current) {
          setLoadingStudents(false);
        }
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [selectedSectionId, rosterAttempt]);

  // 4. جلب الحضور فقط بعد اكتمال قائمة تلاميذ القسم المختار نفسه (بعدّاد مستقل وإلغاء فعلي)
  useEffect(() => {
    if (!selectedSectionId || rosterSectionId !== selectedSectionId || students.length === 0) {
      attendanceAbortRef.current?.abort();
      attendanceAbortRef.current = null;
      setAttendanceLoading(false);
      return;
    }

    attendanceAbortRef.current?.abort();
    const controller = new AbortController();
    attendanceAbortRef.current = controller;
    const seq = ++attendanceSeqRef.current;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SECTION_REQUEST_TIMEOUT_MS);

    setAttendanceLoading(true);
    setAttendanceError(null);
    setConflictNotice(null);

    teacherAPI
      .getAttendance(selectedSectionId, attendanceDate, { signal: controller.signal, forceRefresh: true })
      .then(async (att) => {
        window.clearTimeout(timeoutId);
        if (timedOut || controller.signal.aborted || seq !== attendanceSeqRef.current) return;
        setIsRecordedDay(Boolean(att.is_recorded));

        const newAtt: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
        const newNotes: Record<number, string> = {};
        const serverMap: Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }> = {};

        students.forEach((st) => {
          const rec = att.records?.[st.enrollment_id];
          const status = rec ? rec.status : 'present';
          const note = rec?.note || '';
          newAtt[st.enrollment_id] = status;
          newNotes[st.enrollment_id] = note;
          serverMap[st.enrollment_id] = { status, note };
        });

        serverAttendanceRef.current = serverMap;

        let finalAtt = { ...newAtt };
        let finalNotes = { ...newNotes };
        const finalDirty = new Set<number>();
        let draftTimestamp: number | null = null;
        const validIds = new Set(students.map((s) => s.enrollment_id));

        const queuedOps = (await listSyncOperationsForCurrentUser()).filter(
          (op) =>
            op.operationType === 'attendance' &&
            op.sectionId === selectedSectionId &&
            op.targetDate === attendanceDate &&
            op.status !== 'synced'
        );
        if (controller.signal.aborted || seq !== attendanceSeqRef.current) return;
        queuedOps.forEach((op) => {
          const entries = Array.isArray((op.payload as any)?.entries)
            ? ((op.payload as any).entries as AttendanceEntry[])
            : [];
          entries.forEach((entry) => {
            if (!validIds.has(entry.enrollment_id)) return;
            finalAtt[entry.enrollment_id] = entry.status;
            finalNotes[entry.enrollment_id] = entry.note || '';
          });
        });

        if (attDraftKey) {
          const storedDraft = await loadDraft<{
            attendanceState: Record<number, 'present' | 'absent' | 'late' | 'excused'>;
            notesState: Record<number, string>;
            dirtyIds: number[];
          }>(attDraftKey);
          if (controller.signal.aborted || seq !== attendanceSeqRef.current) return;
          if (storedDraft?.data && Array.isArray(storedDraft.data.dirtyIds)) {
            storedDraft.data.dirtyIds.forEach((eid) => {
              if (!validIds.has(eid)) return;
              if (storedDraft.data.attendanceState?.[eid]) {
                finalAtt[eid] = storedDraft.data.attendanceState[eid];
              }
              if (typeof storedDraft.data.notesState?.[eid] === 'string') {
                finalNotes[eid] = storedDraft.data.notesState[eid];
              }
              finalDirty.add(eid);
            });
            if (finalDirty.size > 0) {
              draftTimestamp = storedDraft.updatedAt;
            }
          }
        }

        attendanceStateRef.current = finalAtt;
        notesStateRef.current = finalNotes;
        dirtyEnrollmentsRef.current = finalDirty;
        setAttendanceState(finalAtt);
        setNotesState(finalNotes);
        setDirtyEnrollments(finalDirty);
        setAttendanceLocalDraftAt(draftTimestamp);
        setAttendanceError(null);
      })
      .catch(async (err) => {
        window.clearTimeout(timeoutId);
        const isTimeout = timedOut || err?.code === 'ECONNABORTED';
        if (
          seq !== attendanceSeqRef.current ||
          (!isTimeout && (controller.signal.aborted || isRequestCanceledError(err)))
        ) {
          return;
        }
        const isOfflineErr =
          !isTimeout &&
          (!checkBrowserOnline() || useAppStore.getState().isOffline || isNetworkOfflineError(err));
        if (isTimeout) {
          console.error('Timed out loading attendance for date:', err);
          setAttendanceError('انتهت مهلة جلب سجل الحضور لهذا اليوم. يرجى إعادة المحاولة.');
        } else if (!isOfflineErr) {
          console.error('Failed to load attendance for date:', err);
          setAttendanceError(
            err?.response?.data?.message || 'تعذر جلب سجل الحضور لهذا اليوم من الخادم.'
          );
        }
        const validIds = new Set(students.map((s) => s.enrollment_id));
        const finalAtt: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
        const finalNotes: Record<number, string> = {};
        const finalDirty = new Set<number>();
        let hasRestoredState = false;

        students.forEach((st) => {
          finalAtt[st.enrollment_id] = 'present';
          finalNotes[st.enrollment_id] = '';
        });

        const queuedOps = (await listSyncOperationsForCurrentUser()).filter(
          (op) =>
            op.operationType === 'attendance' &&
            op.sectionId === selectedSectionId &&
            op.targetDate === attendanceDate &&
            op.status !== 'synced'
        );
        if (seq !== attendanceSeqRef.current || (!isTimeout && controller.signal.aborted)) return;
        queuedOps.forEach((op) => {
          const entries = Array.isArray((op.payload as any)?.entries)
            ? ((op.payload as any).entries as AttendanceEntry[])
            : [];
          entries.forEach((entry) => {
            if (!validIds.has(entry.enrollment_id)) return;
            finalAtt[entry.enrollment_id] = entry.status;
            finalNotes[entry.enrollment_id] = entry.note || '';
            hasRestoredState = true;
          });
        });

        if (attDraftKey) {
          const storedDraft = await loadDraft<{
            attendanceState: Record<number, 'present' | 'absent' | 'late' | 'excused'>;
            notesState: Record<number, string>;
            dirtyIds: number[];
          }>(attDraftKey);
          if (seq !== attendanceSeqRef.current || (!isTimeout && controller.signal.aborted)) return;
          if (storedDraft?.data) {
            students.forEach((st) => {
              if (storedDraft.data.dirtyIds?.includes(st.enrollment_id) && validIds.has(st.enrollment_id)) {
                finalAtt[st.enrollment_id] = storedDraft.data.attendanceState?.[st.enrollment_id] || finalAtt[st.enrollment_id];
                finalNotes[st.enrollment_id] = storedDraft.data.notesState?.[st.enrollment_id] || '';
                finalDirty.add(st.enrollment_id);
                hasRestoredState = true;
              }
            });
            if (finalDirty.size > 0) {
              setAttendanceLocalDraftAt(storedDraft.updatedAt);
            }
          }
        }

        if (hasRestoredState) {
          attendanceStateRef.current = finalAtt;
          notesStateRef.current = finalNotes;
          dirtyEnrollmentsRef.current = finalDirty;
          setAttendanceState(finalAtt);
          setNotesState(finalNotes);
          setDirtyEnrollments(finalDirty);
        } else if (isOfflineErr) {
          attendanceStateRef.current = finalAtt;
          notesStateRef.current = finalNotes;
          dirtyEnrollmentsRef.current = finalDirty;
          setAttendanceState(finalAtt);
          setNotesState(finalNotes);
          setDirtyEnrollments(finalDirty);
        }
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (attendanceAbortRef.current === controller) {
          attendanceAbortRef.current = null;
        }
        if ((timedOut || !controller.signal.aborted) && seq === attendanceSeqRef.current) {
          setAttendanceLoading(false);
        }
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [selectedSectionId, rosterSectionId, attendanceDate, students, attDraftKey, attendanceAttempt]);

  // --- Actions ---

  const handleAttendanceToggle = (enrollmentId: number, status: 'present' | 'absent' | 'late' | 'excused') => {
    const nextAtt = { ...attendanceStateRef.current, [enrollmentId]: status };
    const nextDirty = new Set(dirtyEnrollmentsRef.current);
    nextDirty.add(enrollmentId);
    attendanceStateRef.current = nextAtt;
    dirtyEnrollmentsRef.current = nextDirty;
    setAttendanceState(nextAtt);
    setDirtyEnrollments(nextDirty);
    persistAttendanceDraft(nextAtt, notesStateRef.current, nextDirty);
  };

  const handleNoteChange = (enrollmentId: number, note: string) => {
    const nextNotes = { ...notesStateRef.current, [enrollmentId]: note };
    const nextDirty = new Set(dirtyEnrollmentsRef.current);
    nextDirty.add(enrollmentId);
    notesStateRef.current = nextNotes;
    dirtyEnrollmentsRef.current = nextDirty;
    setNotesState(nextNotes);
    setDirtyEnrollments(nextDirty);
    persistAttendanceDraft(attendanceStateRef.current, nextNotes, nextDirty);
  };

  const handleMarkAllPresent = () => {
    const allPresent: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
    const dirty = new Set<number>();
    students.forEach((st) => {
      allPresent[st.enrollment_id] = 'present';
      dirty.add(st.enrollment_id);
    });
    attendanceStateRef.current = allPresent;
    dirtyEnrollmentsRef.current = dirty;
    setAttendanceState(allPresent);
    setDirtyEnrollments(dirty);
    persistAttendanceDraft(allPresent, notesStateRef.current, dirty);
  };

  const handleKeepLocalChanges = () => {
    if (conflictNotice) {
      serverAttendanceRef.current = conflictNotice.incoming;
      setConflictNotice(null);
    }
  };

  const handleApplyServerChanges = () => {
    if (conflictNotice) {
      const newAtt: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
      const newNotes: Record<number, string> = {};
      Object.entries(conflictNotice.incoming).forEach(([idStr, rec]) => {
        const id = Number(idStr);
        newAtt[id] = rec.status;
        newNotes[id] = rec.note || '';
      });
      const emptyDirty = new Set<number>();
      attendanceStateRef.current = newAtt;
      notesStateRef.current = newNotes;
      dirtyEnrollmentsRef.current = emptyDirty;
      setAttendanceState(newAtt);
      setNotesState(newNotes);
      setDirtyEnrollments(emptyDirty);
      serverAttendanceRef.current = conflictNotice.incoming;
      setConflictNotice(null);
      if (attDraftKey) void clearDraft(attDraftKey);
      setAttendanceLocalDraftAt(null);
    }
  };

  const handleDiscardAttendanceDraft = async () => {
    if (attDraftKey) {
      await clearDraft(attDraftKey);
    }
    setAttendanceLocalDraftAt(null);
    const serverAtt: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
    const serverNotes: Record<number, string> = {};
    students.forEach((st) => {
      const s = serverAttendanceRef.current[st.enrollment_id];
      serverAtt[st.enrollment_id] = s ? s.status : 'present';
      serverNotes[st.enrollment_id] = s?.note || '';
    });
    const emptyDirty = new Set<number>();
    attendanceStateRef.current = serverAtt;
    notesStateRef.current = serverNotes;
    dirtyEnrollmentsRef.current = emptyDirty;
    setAttendanceState(serverAtt);
    setNotesState(serverNotes);
    setDirtyEnrollments(emptyDirty);
  };

  const handleSaveAttendance = async () => {
    if (!selectedSection || students.length === 0) return;

    const entries: AttendanceEntry[] = students.map((s) => ({
      enrollment_id: s.enrollment_id,
      status: attendanceState[s.enrollment_id] || 'present',
      note: notesState[s.enrollment_id]?.trim() || undefined,
    }));

    const queueAttendanceLocally = async (clientOpId?: string) => {
      await enqueueOfflineOperation({
        clientOperationId: clientOpId,
        operationType: 'attendance',
        title: `حضور ${selectedSection.level || ''} (${selectedSection.name}) • ${attendanceDate}`,
        sectionId: selectedSection.id,
        targetDate: attendanceDate,
        payload: {
          section_id: selectedSection.id,
          date: attendanceDate,
          entries,
        },
      });
      const emptyDirty = new Set<number>();
      dirtyEnrollmentsRef.current = emptyDirty;
      setDirtyEnrollments(emptyDirty);
      setConflictNotice(null);
      if (attDraftKey) {
        await clearDraft(attDraftKey);
      }
      setAttendanceLocalDraftAt(null);
      setFeedbackMessage({
        type: 'success',
        text: `${SYNC_STATUS_LABELS.pending} — حُفظ سجل حضور (${entries.length} تلميذ) ليوم ${attendanceDate} وسيُرسل تلقائياً فور عودة الاتصال.`,
      });
    };

    if (isOffline || !checkBrowserOnline()) {
      setSavingAttendance(true);
      setFeedbackMessage(null);
      try {
        await queueAttendanceLocally();
      } catch (err: any) {
        setFeedbackMessage({
          type: 'error',
          text: err?.message || 'تعذر حفظ سجل الحضور محلياً على هذا الجهاز.',
        });
      } finally {
        setSavingAttendance(false);
      }
      return;
    }

    setSavingAttendance(true);
    setFeedbackMessage(null);
    const opId = generateClientOperationId();

    try {
      const res = await teacherAPI.saveAttendance(selectedSection.id, attendanceDate, entries, {
        client_operation_id: opId,
        idempotency_key: `sync:${opId}`,
        client_sent_at: new Date().toISOString(),
      });
      setIsRecordedDay(true);
      const emptyDirty = new Set<number>();
      dirtyEnrollmentsRef.current = emptyDirty;
      setDirtyEnrollments(emptyDirty);
      setConflictNotice(null);
      if (attDraftKey) {
        await clearDraft(attDraftKey);
      }
      setAttendanceLocalDraftAt(null);
      setFeedbackMessage({
        type: 'success',
        text: `تم حفظ الحضور في المنظومة بنجاح (${res.saved || entries.length} تلميذ). تم إشعار أولياء التلاميذ بالغيابات.`,
      });

      // إعادة الاستعلام للتأكد من مزامنة السجلات مع الخادم
      const refreshed = await teacherAPI.getAttendance(selectedSection.id, attendanceDate);
      if (refreshed?.records) {
        const syncedState: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
        const syncedNotes: Record<number, string> = {};
        const serverMap: Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }> = {};

        students.forEach((st) => {
          const rec = refreshed.records[st.enrollment_id];
          const stStatus = rec ? rec.status : (attendanceState[st.enrollment_id] || 'present');
          const stNote = rec?.note || (notesState[st.enrollment_id] || '');
          syncedState[st.enrollment_id] = stStatus;
          syncedNotes[st.enrollment_id] = stNote;
          serverMap[st.enrollment_id] = { status: stStatus, note: stNote };
        });

        serverAttendanceRef.current = serverMap;
        attendanceStateRef.current = syncedState;
        notesStateRef.current = syncedNotes;
        setAttendanceState(syncedState);
        setNotesState(syncedNotes);
      }
    } catch (err: any) {
      if (checkOfflineActionError(err) || isNetworkOfflineError(err)) {
        await queueAttendanceLocally(opId);
        return;
      }
      console.error('Error saving attendance:', err);
      const text = err?.response?.data?.message || err?.message || 'تعذر حفظ الحضور في المنظومة. تأكد من اتصالك بالإنترنت وأعد المحاولة.';
      setFeedbackMessage({
        type: 'error',
        text,
      });
    } finally {
      setSavingAttendance(false);
    }
  };

  const gradesSeqRef = useRef<number>(0);

  const loadSectionGrades = useCallback(async () => {
    if (!selectedSectionId) return;
    gradesAbortRef.current?.abort();
    const controller = new AbortController();
    gradesAbortRef.current = controller;
    const seq = ++gradesSeqRef.current;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SECTION_REQUEST_TIMEOUT_MS);

    setLoadingGrades(true);
    setGradesError(null);
    setGradeLocalDraftAt(null);
    const activeSubject = subject.trim();
    const gDraftKey = activeSubject ? `teacher:grades:${selectedSectionId}:${activeSubject}:${term}` : null;
    try {
      const res = await teacherAPI.getSectionResults(selectedSectionId, activeSubject, term, {
        signal: controller.signal,
        forceRefresh: true,
      });
      window.clearTimeout(timeoutId);
      if (timedOut || controller.signal.aborted || seq !== gradesSeqRef.current) return;
      setGradesWorkflowEnabled(true);
      const subjectsList = Array.isArray(res?.assigned_subjects) ? res.assigned_subjects : [];
      setAssignedSubjects(subjectsList);

      // إذا لم يحدد المعلم مادة بعد وكانت لديه مواد مسندة، نختار الأولى تلقائياً ثم يعاد التحميل
      if (!activeSubject && subjectsList.length > 0) {
        setSubject(subjectsList[0]);
        return;
      }

      const map: Record<number, WorkflowResultRecord> = {};
      const nextScores: Record<number, string> = {};
      (res?.data || []).forEach((item) => {
        map[item.enrollment_id] = item;
        nextScores[item.enrollment_id] = String(item.score);
      });

      if (gDraftKey) {
        const localDraft = await loadDraft<{ scores: Record<number, string> }>(gDraftKey);
        if (timedOut || controller.signal.aborted || seq !== gradesSeqRef.current) return;
        if (localDraft?.data?.scores) {
          let restoredAny = false;
          Object.entries(localDraft.data.scores).forEach(([idStr, draftVal]) => {
            const eid = Number(idStr);
            const existing = map[eid];
            const isLocked = existing && existing.status !== 'draft' && existing.status !== 'returned';
            if (!isLocked && typeof draftVal === 'string' && draftVal !== (nextScores[eid] ?? '')) {
              nextScores[eid] = draftVal;
              restoredAny = true;
            }
          });
          if (restoredAny) {
            setGradeLocalDraftAt(localDraft.updatedAt);
          } else {
            await clearDraft(gDraftKey);
          }
        }
      }

      setResultsByEnrollment(map);
      scoresStateRef.current = nextScores;
      setScoresState(nextScores);
      setGradesError(null);
    } catch (err: any) {
      window.clearTimeout(timeoutId);
      const isTimeout = timedOut || err?.code === 'ECONNABORTED';
      if (
        seq !== gradesSeqRef.current ||
        (!isTimeout && (controller.signal.aborted || isRequestCanceledError(err)))
      ) {
        return;
      }
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        // العلم معطّل على الخادم أو لم يُحدَّث كاش المسارات: نُظهر رسالة «هذه الوظيفة غير متاحة حالياً»
        setGradesWorkflowEnabled(false);
      } else if (err?.response?.status === 403) {
        setGradesError(err?.response?.data?.message || 'هذه المادة غير مسندة لك في هذا القسم.');
      } else {
        let restoredFromDraft = false;
        if (gDraftKey) {
          const localDraft = await loadDraft<{ scores: Record<number, string> }>(gDraftKey);
          if (seq !== gradesSeqRef.current || (!isTimeout && controller.signal.aborted)) return;
          if (localDraft?.data?.scores) {
            scoresStateRef.current = localDraft.data.scores;
            setScoresState(localDraft.data.scores);
            setGradeLocalDraftAt(localDraft.updatedAt);
            restoredFromDraft = true;
          }
        }
        if (isTimeout) {
          setGradesError('انتهت مهلة تحميل أعداد هذا القسم. يرجى إعادة المحاولة.');
        } else if (!restoredFromDraft || !isNetworkOfflineError(err)) {
          setGradesError(
            err?.response?.data?.message || 'تعذر تحميل أعداد هذا القسم من الخادم. تحقق من اتصالك وأعد المحاولة.'
          );
        }
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (gradesAbortRef.current === controller) {
        gradesAbortRef.current = null;
      }
      if ((timedOut || !controller.signal.aborted) && seq === gradesSeqRef.current) {
        setLoadingGrades(false);
      }
    }
  }, [selectedSectionId, subject, term]);

  const handleScoreChange = (enrollmentId: number, value: string) => {
    const next = {
      ...scoresStateRef.current,
      [enrollmentId]: value,
    };
    scoresStateRef.current = next;
    setScoresState(next);
    if (gradeDraftKey) {
      setGradeLocalDraftAt(Date.now());
      void saveDraft(
        gradeDraftKey,
        { scores: next },
        `مسودة أعداد ${subject.trim()} (${term})`
      );
    }
  };

  const handleDiscardGradesDraft = async () => {
    if (gradeDraftKey) {
      await clearDraft(gradeDraftKey);
    }
    setGradeLocalDraftAt(null);
    await loadSectionGrades();
  };

  useEffect(() => {
    if (activeTab === 'grades' && selectedSectionId) {
      void loadSectionGrades();
    }
    return () => {
      gradesAbortRef.current?.abort();
    };
  }, [activeTab, selectedSectionId, loadSectionGrades]);

  const handleSaveGradesDraft = async () => {
    if (!selectedSection) return;
    if (isOffline) {
      setFeedbackMessage({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت حالياً. تم حفظ الأعداد المدخلة كمسودة محلية على هذا الجهاز ولن تُرفع إلى الخادم حتى يعود الاتصال وتضغط على الحفظ بنفسك.',
      });
      return;
    }
    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      setFeedbackMessage({ type: 'error', text: 'يرجى تحديد المادة التعليمية أولاً.' });
      return;
    }

    setFeedbackMessage(null);
    setGradeConflictBanner(null);

    const newEntries: Array<{ enrollment_id: number; score: number; idempotency_key: string }> = [];
    const existingEdits: Array<{ result: WorkflowResultRecord; score: number }> = [];
    const batchKey = `g-${selectedSection.id}-${term}-${Date.now()}`;

    for (const st of students) {
      const existing = resultsByEnrollment[st.enrollment_id];
      const isLocked =
        existing && existing.status !== 'draft' && existing.status !== 'returned';
      if (isLocked) continue;

      const raw = (scoresState[st.enrollment_id] ?? '').trim();
      if (raw === '') continue;

      const num = Number(raw);
      if (Number.isNaN(num) || num < 0 || num > 20) {
        setFeedbackMessage({
          type: 'error',
          text: `العلامة المدخلة للتلميذ ${st.name} يجب أن تكون بين 0 و 20.`,
        });
        return;
      }
      const rounded = Math.round(num * 100) / 100;

      if (existing) {
        if (Math.abs(rounded - Number(existing.score)) > 0.001) {
          existingEdits.push({ result: existing, score: rounded });
        }
      } else {
        newEntries.push({
          enrollment_id: st.enrollment_id,
          score: rounded,
          idempotency_key: `${batchKey}-${st.enrollment_id}`,
        });
      }
    }

    if (newEntries.length === 0 && existingEdits.length === 0) {
      setFeedbackMessage({ type: 'error', text: 'لا توجد أعداد جديدة أو معدّلة لحفظها كمسودة.' });
      return;
    }

    setSavingGrades(true);
    try {
      let savedCount = 0;

      if (newEntries.length > 0) {
        const res = await teacherAPI.saveResults(
          selectedSection.id,
          trimmedSubject,
          term,
          newEntries,
          false
        );
        savedCount += res?.saved ?? newEntries.length;
      }

      for (const editItem of existingEdits) {
        await teacherAPI.updateResult(
          editItem.result.id,
          editItem.score,
          editItem.result.lock_version
        );
        savedCount += 1;
      }

      if (gradeDraftKey) {
        await clearDraft(gradeDraftKey);
      }
      setGradeLocalDraftAt(null);
      setFeedbackMessage({
        type: 'success',
        text: `تم حفظ المسودة بنجاح (${savedCount} سجل). يمكنك المراجعة ثم الإرسال للإدارة.`,
      });
      await loadSectionGrades();
    } catch (err: any) {
      if (err?.response?.status === 409 && err?.response?.data?.conflict) {
        setGradeConflictBanner(
          err?.response?.data?.message ||
            'تم تعديل أحد الأعداد من جلسة أحدث. تم تحديث البيانات لعرض القيمة الحالية.'
        );
        await loadSectionGrades();
      } else {
        setFeedbackMessage({
          type: 'error',
          text: err?.response?.data?.message || err?.message || 'تعذر حفظ مسودة الأعداد.',
        });
      }
    } finally {
      setSavingGrades(false);
    }
  };

  const handleSubmitGradesToAdmin = async () => {
    if (!selectedSection) return;
    if (isOffline) {
      setFeedbackMessage({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت. يمنع إرسال الأعداد للإدارة في وضع عدم الاتصال.',
      });
      return;
    }
    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      setFeedbackMessage({ type: 'error', text: 'يرجى تحديد المادة التعليمية أولاً.' });
      return;
    }
    setSubmittingGrades(true);
    setFeedbackMessage(null);
    try {
      const res = await teacherAPI.submitResults(selectedSection.id, trimmedSubject, term);
      if ((res?.submitted ?? 0) === 0) {
        setFeedbackMessage({
          type: 'error',
          text: 'لا توجد مسودات أو أعداد مُرجَعة جاهزة للإرسال. احفظ المسودة أولاً.',
        });
      } else {
        if (gradeDraftKey) {
          await clearDraft(gradeDraftKey);
        }
        setGradeLocalDraftAt(null);
        setFeedbackMessage({
          type: 'success',
          text: `تم إرسال ${res.submitted} عدد للإدارة للمراجعة والاعتماد.`,
        });
      }
      await loadSectionGrades();
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'تعذر إرسال الأعداد للإدارة.',
      });
    } finally {
      setSubmittingGrades(false);
    }
  };

  const handleRecallGrade = async (resultId: number) => {
    if (isOffline) {
      setFeedbackMessage({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت. يتطلب إلغاء الإرسال اتصالاً بالخادم.',
      });
      return;
    }
    setFeedbackMessage(null);
    try {
      const res = await teacherAPI.recallResult(resultId);
      setFeedbackMessage({
        type: 'success',
        text: res?.message || 'تم إلغاء الإرسال وإعادة العدد إلى المسودة.',
      });
      await loadSectionGrades();
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'تعذر إلغاء الإرسال (ربما تمت مراجعته من الإدارة).',
      });
      await loadSectionGrades();
    }
  };

  const handleExportTeacherGrades = async (kind: 'xlsx' | 'csv' | 'pdf') => {
    if (!selectedSection) return;
    const exportList = students
      .map((st) => {
        const rec = resultsByEnrollment[st.enrollment_id];
        if (rec?.deleted_at) return null;
        const scoreVal = rec ? rec.score : scoresState[st.enrollment_id];
        if (scoreVal === undefined || scoreVal === '') return null;
        return {
          level: selectedSection.level || '—',
          section: selectedSection.name,
          subject: subject.trim() || '—',
          student_name: st.name,
          student_code: st.student_code || null,
          score: scoreVal,
          term,
          status: rec?.status || 'draft',
          deleted_at: rec?.deleted_at || null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (exportList.length === 0) {
      setFeedbackMessage({ type: 'error', text: 'لا توجد أعداد مرصودة للتصدير في هذا الكشف.' });
      return;
    }

    const dataset = buildGradeExportDataset(exportList);
    const filename = `grades-section-${selectedSection.id}-${term}-${new Date().toISOString().slice(0, 10)}`;

    if (kind === 'csv') {
      exportToCSV(filename, dataset.headers, dataset.rows);
    } else if (kind === 'xlsx') {
      const { exportToXlsx } = await import('../../utils/exportXlsx');
      exportToXlsx(filename, `${selectedSection.name}-${term}`, dataset.headers, dataset.rows);
    } else {
      const { exportGradesToPdf } = await import('../../utils/exportPdf');
      await exportGradesToPdf({
        filename,
        title: `كشف أعداد القسم ${selectedSection.name}`,
        subtitle: `المستوى: ${selectedSection.level || '—'} | المادة: ${subject.trim()} | الفترة: ${GRADE_TERM_LABELS[term] || term}`,
        headers: dataset.headers,
        rows: dataset.rows,
      });
    }
  };

  const fetchHomeworkList = useCallback(async () => {
    if (!selectedSectionId) return;
    homeworkAbortRef.current?.abort();
    const controller = new AbortController();
    homeworkAbortRef.current = controller;
    const seq = ++homeworkSeqRef.current;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SECTION_REQUEST_TIMEOUT_MS);

    setHomeworkLoading(true);
    setHomeworkError(null);
    try {
      const res = await teacherAPI.listHomework(selectedSectionId, {
        signal: controller.signal,
        forceRefresh: true,
      });
      window.clearTimeout(timeoutId);
      if (timedOut || controller.signal.aborted || seq !== homeworkSeqRef.current) return;
      setHomeworkList(Array.isArray(res?.homework) ? res.homework : []);
      setHomeworkError(null);
    } catch (err: any) {
      window.clearTimeout(timeoutId);
      const isTimeout = timedOut || err?.code === 'ECONNABORTED';
      if (
        seq !== homeworkSeqRef.current ||
        (!isTimeout && (controller.signal.aborted || isRequestCanceledError(err)))
      ) {
        return;
      }
      if (isTimeout) {
        console.error('Timed out loading homework list:', err);
        setHomeworkError('انتهت مهلة جلب واجبات القسم. يرجى إعادة المحاولة.');
      } else if (!isNetworkOfflineError(err)) {
        console.error('Failed to load homework list:', err);
        setHomeworkError(err?.response?.data?.message || 'تعذر جلب واجبات القسم من الخادم.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (homeworkAbortRef.current === controller) {
        homeworkAbortRef.current = null;
      }
      if ((timedOut || !controller.signal.aborted) && seq === homeworkSeqRef.current) {
        setHomeworkLoading(false);
      }
    }
  }, [selectedSectionId]);

  const fetchCapturesList = useCallback(async () => {
    if (!selectedSectionId) return;
    capturesAbortRef.current?.abort();
    const controller = new AbortController();
    capturesAbortRef.current = controller;
    const seq = ++capturesSeqRef.current;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SECTION_REQUEST_TIMEOUT_MS);

    setLoadingCaptures(true);
    try {
      const res = await teacherAPI.listCaptures(selectedSectionId, {
        signal: controller.signal,
        forceRefresh: true,
      });
      window.clearTimeout(timeoutId);
      if (timedOut || controller.signal.aborted || seq !== capturesSeqRef.current) return;
      setSectionCaptures(Array.isArray(res?.captures) ? res.captures : []);
    } catch (err: any) {
      window.clearTimeout(timeoutId);
      const isTimeout = timedOut || err?.code === 'ECONNABORTED';
      if (
        seq !== capturesSeqRef.current ||
        (!isTimeout && (controller.signal.aborted || isRequestCanceledError(err)))
      ) {
        return;
      }
      console.error('Failed to load section captures:', err);
    } finally {
      window.clearTimeout(timeoutId);
      if (capturesAbortRef.current === controller) {
        capturesAbortRef.current = null;
      }
      if ((timedOut || !controller.signal.aborted) && seq === capturesSeqRef.current) {
        setLoadingCaptures(false);
      }
    }
  }, [selectedSectionId]);

  useEffect(() => {
    if (selectedSectionId) {
      void fetchCapturesList();
    }
    return () => {
      capturesAbortRef.current?.abort();
    };
  }, [selectedSectionId, fetchCapturesList]);

  useEffect(() => {
    if (activeTab === 'homework' && selectedSectionId) {
      void fetchHomeworkList();
    }
    return () => {
      homeworkAbortRef.current?.abort();
    };
  }, [activeTab, selectedSectionId, fetchHomeworkList]);

  useEffect(() => {
    const onSynced = (evt: Event) => {
      const detail = (evt as CustomEvent<OfflineSyncItem>).detail;
      if (!detail) return;
      if (detail.operationType === 'homework_create' || detail.operationType === 'homework_update') {
        void fetchHomeworkList();
      } else if (
        detail.operationType === 'attendance' &&
        selectedSectionId === detail.sectionId &&
        attendanceDate === detail.targetDate &&
        students.length > 0
      ) {
        void teacherAPI.getAttendance(selectedSectionId, attendanceDate).then((refreshed) => {
          setIsRecordedDay(Boolean(refreshed?.is_recorded));
          if (!refreshed?.records) return;
          const syncedState: Record<number, 'present' | 'absent' | 'late' | 'excused'> = {};
          const syncedNotes: Record<number, string> = {};
          const serverMap: Record<number, { status: 'present' | 'absent' | 'late' | 'excused'; note?: string }> = {};
          students.forEach((st) => {
            const rec = refreshed.records[st.enrollment_id];
            const stStatus = rec ? rec.status : 'present';
            const stNote = rec?.note || '';
            syncedState[st.enrollment_id] = stStatus;
            syncedNotes[st.enrollment_id] = stNote;
            serverMap[st.enrollment_id] = { status: stStatus, note: stNote };
          });
          serverAttendanceRef.current = serverMap;
          attendanceStateRef.current = syncedState;
          notesStateRef.current = syncedNotes;
          setAttendanceState(syncedState);
          setNotesState(syncedNotes);
        }).catch(() => {
          // ignore background refresh error
        });
      }
    };
    window.addEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSynced);
    return () => window.removeEventListener(OFFLINE_SYNC_COMPLETED_EVENT, onSynced);
  }, [fetchHomeworkList, selectedSectionId, attendanceDate, students]);

  const handlePostAnnouncement = async () => {
    if (!selectedSection || !announcementTitle.trim() || !announcementBody.trim()) {
      setFeedbackMessage({
        type: 'error',
        text: 'يرجى ملء العنوان وتفاصيل الواجب أو التنبيه.',
      });
      return;
    }

    const title = announcementTitle.trim();
    const description = announcementBody.trim();
    const hwSubject = selectedSection.level || 'واجب مدرسي';

    const queueHomeworkLocally = async (clientOpId?: string) => {
      if (editingLocalOpId) {
        await updateQueuedHomeworkCreate(editingLocalOpId, {
          title,
          description,
          subject: hwSubject,
        });
      } else if (editingHomeworkId) {
        await enqueueOfflineOperation({
          clientOperationId: clientOpId,
          operationType: 'homework_update',
          title: `تعديل واجب: ${title}`,
          sectionId: selectedSection.id,
          homeworkId: editingHomeworkId,
          payload: {
            homework_id: editingHomeworkId,
            title,
            description,
            subject: hwSubject,
          },
        });
      } else {
        await enqueueOfflineOperation({
          clientOperationId: clientOpId,
          operationType: 'homework_create',
          title: `واجب: ${title}`,
          sectionId: selectedSection.id,
          payload: {
            section_id: selectedSection.id,
            title,
            description,
            subject: hwSubject,
          },
        });
      }

      setAnnouncementTitle('');
      setAnnouncementBody('');
      setEditingHomeworkId(null);
      setEditingLocalOpId(null);
      setFeedbackMessage({
        type: 'success',
        text: `${SYNC_STATUS_LABELS.pending} — حُفظ الواجب «${title}» محلياً لقسم ${selectedSection.level} (${selectedSection.name}) وسيُرسل تلقائياً عند عودة الاتصال.`,
      });
    };

    if (isOffline || !checkBrowserOnline() || editingLocalOpId) {
      setSavingAnnouncement(true);
      setFeedbackMessage(null);
      try {
        await queueHomeworkLocally();
      } catch (err: any) {
        setFeedbackMessage({
          type: 'error',
          text: err?.message || 'تعذر حفظ الواجب محلياً على هذا الجهاز.',
        });
      } finally {
        setSavingAnnouncement(false);
      }
      return;
    }

    setSavingAnnouncement(true);
    setFeedbackMessage(null);
    const opId = generateClientOperationId();
    const syncMeta = {
      client_operation_id: opId,
      idempotency_key: `sync:${opId}`,
      client_sent_at: new Date().toISOString(),
    };

    try {
      if (editingHomeworkId) {
        await teacherAPI.updateHomework({
          id: editingHomeworkId,
          title,
          description,
          subject: hwSubject,
          ...syncMeta,
        });
        setFeedbackMessage({
          type: 'success',
          text: `تم تعديل الواجب بنجاح لقسم ${selectedSection.level} (${selectedSection.name}).`,
        });
      } else {
        await teacherAPI.postHomework({
          section_id: selectedSection.id,
          title,
          description,
          subject: hwSubject,
          ...syncMeta,
        });
        setFeedbackMessage({
          type: 'success',
          text: `تم نشر الواجب بنجاح لقسم ${selectedSection.level} (${selectedSection.name}).`,
        });
      }
      setAnnouncementTitle('');
      setAnnouncementBody('');
      setEditingHomeworkId(null);
      setEditingLocalOpId(null);
      await fetchHomeworkList();
    } catch (err: any) {
      if (checkOfflineActionError(err) || isNetworkOfflineError(err)) {
        await queueHomeworkLocally(opId);
        return;
      }
      console.error('Error posting homework:', err);
      setFeedbackMessage({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'فشل في نشر/تعديل الواجب. يرجى المحاولة لاحقاً.',
      });
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleEditHomework = (hw: any) => {
    setEditingLocalOpId(null);
    setEditingHomeworkId(hw.id);
    setAnnouncementTitle(hw.title || '');
    setAnnouncementBody(hw.description || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditLocalHomework = (op: OfflineSyncItem) => {
    setEditingHomeworkId(null);
    setEditingLocalOpId(op.clientOperationId);
    setAnnouncementTitle(String((op.payload as any)?.title || ''));
    setAnnouncementBody(String((op.payload as any)?.description || ''));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHomework = async (id: number) => {
    if (isOffline) {
      setFeedbackMessage({
        type: 'error',
        text: 'أنت غير متصل بالإنترنت. يتطلب حذف الواجب اتصالاً بالخادم.',
      });
      return;
    }
    if (!window.confirm('هل أنت متأكد من حذف هذا الواجب؟')) return;
    setSavingAnnouncement(true);
    setFeedbackMessage(null);
    try {
      await teacherAPI.deleteHomework(id);
      setFeedbackMessage({
        type: 'success',
        text: 'تم حذف الواجب بنجاح.',
      });
      await fetchHomeworkList();
    } catch (err: any) {
      console.error('Error deleting homework:', err);
      setFeedbackMessage({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'فشل في حذف الواجب. يرجى المحاولة لاحقاً.',
      });
    } finally {
      setSavingAnnouncement(false);
    }
  };

  // --- Render ---

  if (loadingSections) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-14 bg-slate-200 rounded-2xl w-full" />
        <div className="h-48 bg-slate-100 rounded-3xl w-full" />
      </div>
    );
  }

  // فشل جلب الأقسام — خطأ صريح مع إعادة محاولة (وليس «لا توجد أقسام»)
  if (sectionsError) {
    return (
      <div className="space-y-6">
        <ErrorState
          title="تعذر جلب الأقسام المسندة إليك"
          message="تعذر تحميل أقسامك من الخادم. تحقق من اتصالك بالإنترنت وأعد المحاولة."
          onRetry={() => void fetchSections(false)}
        />
        {feedbackMessage && (
          <div
            className="p-4 rounded-2xl border text-sm font-medium flex items-center gap-3 bg-rose-50 border-rose-200 text-rose-800"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="flex-1">{feedbackMessage.text}</span>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. بطاقة ملخص المعلم الرئيسية بهوية مركّب العناية (Charcoal Hero Card with Warm Amber Accents) */}
      <div className="relative overflow-hidden rounded-3xl bg-[#181824] text-white p-5 sm:p-6 shadow-xl shadow-black/10 border border-white/10">
        <div className="absolute top-0 left-0 w-52 h-52 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-white/10 backdrop-blur-md rounded-2xl inline-flex text-amber-400 border border-white/10">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-white">
                    {isFemale ? 'لوحة المعلّمة اليومية' : 'لوحة المعلّم اليومية'}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    الهيئة التدريسية
                  </span>
                </div>
                <p className="text-xs text-stone-300/80 font-medium mt-0.5">
                  {new Date().toLocaleDateString('ar-TN', { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
              </div>
            </div>

            {selectedSection && (
              <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold border border-white/15 text-white/90">
                القسم النشط: {selectedSection.name}
              </span>
            )}
          </div>

          {/* 3 إحصائيات المعلم (Students, Sections, System Status) */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-white/5 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black text-amber-400 font-mono">{totalStudents}</span>
              <span className="text-[11px] text-stone-300 font-medium">عدد التلاميذ</span>
            </div>

            <div className="bg-white/5 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black text-amber-400 font-mono">{sections.length}</span>
              <span className="text-[11px] text-stone-300 font-medium">الأقسام المسندة</span>
            </div>

            <div className="bg-white/5 backdrop-blur-sm p-3 rounded-2xl text-center border border-white/10">
              <span className="block text-2xl font-black text-amber-400 font-mono">{sections.length > 0 ? 'نشط' : '0'}</span>
              <span className="text-[11px] text-stone-300 font-medium">المراسلات</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. الوصول السريع (5 أزرار: التلاميذ، الواجبات، العلامات، الحضور، الرسائل) */}
      <div className="space-y-3">
        <div className="bg-white dark:bg-stone-900 rounded-2xl px-4 py-3 border border-stone-200/70 dark:border-stone-800 shadow-xs flex items-center justify-between">
          <span className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
            وصول سريع
          </span>
          <span className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-xs">
            ⚡
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2 text-center">
          <Link
            to="/teacher/students"
            className="bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform"
          >
            <div className={`p-2 rounded-xl mb-1.5 ${isFemale ? 'bg-lime-50 text-[#4f8a14] dark:bg-lime-950/60 dark:text-lime-400' : 'bg-sky-50 text-[#1f7fb5] dark:bg-sky-950/60 dark:text-sky-400'}`}>
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
              التلاميذ
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setActiveTab('homework')}
            className={`bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform cursor-pointer ${
              activeTab === 'homework' ? 'ring-2 ring-blue-500' : ''
            }`}
          >
            <div className="p-2 rounded-xl mb-1.5 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
              الواجبات
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('grades')}
            className={`bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform cursor-pointer ${
              activeTab === 'grades' ? 'ring-2 ring-emerald-500' : ''
            }`}
          >
            <div className="p-2 rounded-xl mb-1.5 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
              العلامات
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('attendance')}
            className={`bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform cursor-pointer ${
              activeTab === 'attendance' ? 'ring-2 ring-amber-500' : ''
            }`}
          >
            <div className="p-2 rounded-xl mb-1.5 bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
              الحضور
            </span>
          </button>

          <Link
            to="/teacher/messages"
            className="bg-white dark:bg-slate-800 rounded-2xl p-2.5 border border-slate-100 dark:border-slate-700/80 shadow-xs flex flex-col items-center justify-center hover:scale-105 transition-transform"
          >
            <div className="p-2 rounded-xl mb-1.5 bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 leading-tight">
              الرسائل
            </span>
          </Link>
        </div>

        {/* رابط مباشر لرصد أعداد الامتحانات التجريبية */}
        <Link
          to="/teacher/mock-exams"
          className="bg-white dark:bg-slate-800 rounded-2xl px-4 py-3 border border-amber-200 dark:border-amber-900/50 shadow-xs flex items-center justify-between hover:bg-amber-50/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                رصد أعداد الامتحانات التجريبية
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                إدخال الأعداد واستيراد CSV للمواد المسندة إليك
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-[#0e0e16] text-amber-400 text-xs font-bold">
            فتح الرصد
          </span>
        </Link>
      </div>

      {/* Alert / Feedback Notification */}
      {feedbackMessage && (
        <div
          className={`p-4 rounded-2xl border text-sm font-medium flex items-center gap-3 transition-all ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedbackMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="flex-1">{feedbackMessage.text}</span>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-bold opacity-60 hover:opacity-100 cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* بطاقة حالة المزامنة الأوفلاين للحضور والواجبات */}
      <OfflineSyncStatusCard />

      {/* Sections Carousel / Selector or Notice */}
      {sections.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-slate-200/80 dark:border-slate-700 shadow-xs text-center">
          <div className="w-16 h-16 bg-lime-50 dark:bg-lime-950/40 text-[#4f8a14] dark:text-lime-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-1">لا توجد أقسام مسندة إليك حالياً</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-6">
            يرجى التواصل مع إدارة المدرسة لإسناد الأقسام والفصول الدراسية لحسابك الأكاديمي.
          </p>
          <button
            onClick={() => void fetchSections(false)}
            className={`px-5 py-2.5 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm ${
              isFemale ? 'bg-[#4f8a14] hover:opacity-90' : 'bg-[#1f7fb5] hover:opacity-90'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            إعادة التحقق
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 p-4 sm:p-5 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            اختر القسم للعمل عليه:
          </span>
          <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
            {sections.length} أقسام متاحة
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {sections.map((sec) => {
            const isSelected = selectedSection?.id === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => handleSelectSection(sec)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all shrink-0 cursor-pointer border ${
                  isSelected
                    ? 'border-black bg-[#e9ccff]'
                    : 'border-slate-100 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                    isSelected ? 'bg-purple-600 text-white shadow-xs' : 'bg-white text-slate-500 shadow-2xs'
                  }`}
                >
                  {sec.name}
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${isSelected ? 'text-purple-900' : 'text-slate-800'}`}>
                    {sec.level}
                  </p>
                  <p className="text-[11px] text-slate-400 font-medium">
                    القسم ({sec.name}) • {sec.students_count} تلميذ
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      )}

      {/* شريط الإجراءات للقسم النشط — تصوير واجب/سبورة وجدول الحصص */}
      {selectedSection && (
        <div className="bg-gradient-to-r from-purple-50 via-white to-purple-50/50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-800/80 p-4 rounded-3xl border border-purple-100 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-black shadow-md shadow-purple-600/20 shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <p className="font-extrabold text-sm text-slate-900 dark:text-white">
                قسم {selectedSection.level} ({selectedSection.name})
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                {selectedSection.students_count} تلميذ مسجل • {sectionCaptures.length} صورة سبورة/واجب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCaptureModalOpen(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-xs sm:text-sm shadow-md shadow-purple-600/20 transition-all cursor-pointer hover:scale-[1.02]"
            >
              <Camera className="w-4 h-4" />
              <span>تصوير واجب/سبورة</span>
            </button>

            <Link
              to="/teacher/timetable"
              className="px-3 py-2.5 rounded-2xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 font-bold text-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-purple-600" />
              <span>الجدول</span>
            </Link>
          </div>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex gap-2 p-1.5 bg-slate-100 rounded-2xl">
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'attendance'
              ? 'bg-white text-purple-700 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>المناداة والحضور</span>
        </button>
        <button
          onClick={() => setActiveTab('grades')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'grades'
              ? 'bg-white text-purple-700 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>رصد الأعداد</span>
        </button>
        <button
          onClick={() => setActiveTab('homework')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'homework'
              ? 'bg-white text-purple-700 shadow-xs'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>الواجبات والتنبيهات</span>
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-100 shadow-xs">
        {loadingStudents ? (
          <div className="py-12 text-center text-slate-400 space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-purple-600" />
            <p className="text-xs font-semibold">جاري تحميل قائمة تلاميذ القسم...</p>
          </div>
        ) : rosterError ? (
          <ErrorState
            title={rosterErrorInfo?.title || 'تعذر جلب قائمة تلاميذ هذا القسم'}
            message={
              rosterErrorInfo?.message ||
              'تعذر تحميل قائمة التلاميذ من الخادم. تحقق من اتصالك وأعد المحاولة.'
            }
            onRetry={() => {
              setRosterError(false);
              setRosterErrorInfo(null);
              setRosterAttempt((a) => a + 1);
            }}
          />
        ) : students.length === 0 ? (
          <EmptyState
            icon="👥"
            title="لا يوجد تلاميذ مسجلون في هذا القسم"
            message="لم يتم ربط أي تسجيلات نشطة بهذا القسم في قاعدة البيانات بعد."
          />
        ) : (
          <>
            {/* 1. ATTENDANCE TAB */}
            {activeTab === 'attendance' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">
                        تسجيل الحضور اليومي — {selectedSection?.level} ({selectedSection?.name})
                      </h3>
                      {attendanceLoading ? (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold inline-flex items-center gap-1">
                          <RefreshCw className="w-3 h-3 animate-spin" /> جلب السجل...
                        </span>
                      ) : isRecordedDay ? (
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> مسجل مسبقاً في المنظومة
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 text-xs font-bold inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> غير مسجل بعد لهذا اليوم
                        </span>
                      )}
                      {(() => {
                        const attOps = allSyncItems.filter(
                          (op) =>
                            op.operationType === 'attendance' &&
                            op.sectionId === selectedSectionId &&
                            op.targetDate === attendanceDate
                        );
                        const latestAttOp = attOps[attOps.length - 1];
                        if (!latestAttOp) return null;
                        if (latestAttOp.status === 'synced') {
                          return (
                            <span
                              data-testid="attendance-sync-status-badge"
                              className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {SYNC_STATUS_LABELS.synced} • {formatSyncTimestamp(latestAttOp.syncedAt)}
                            </span>
                          );
                        }
                        if (latestAttOp.status === 'failed') {
                          return (
                            <span
                              data-testid="attendance-sync-status-badge"
                              className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-200 text-xs font-extrabold inline-flex items-center gap-1"
                            >
                              <AlertCircle className="w-3.5 h-3.5" />
                              {SYNC_STATUS_LABELS.failed}
                            </span>
                          );
                        }
                        return (
                          <span
                            data-testid="attendance-sync-status-badge"
                            className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold inline-flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            {SYNC_STATUS_LABELS.pending}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-xs text-slate-500">
                        حدد حالة كل تلميذ ثم اضغط على حفظ الحضور لتثبيتها في المنظومة.
                      </p>
                      {!isRecordedDay && (
                        <button
                          type="button"
                          onClick={handleMarkAllPresent}
                          className="text-xs text-purple-700 hover:text-purple-900 font-bold underline cursor-pointer"
                        >
                          تحديد الكل كحاضر
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:border-purple-600"
                    />
                  </div>
                </div>

                {/* Conflict Notice Banner */}
                {conflictNotice && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                      <div>
                        <p className="font-extrabold text-amber-900">تنبيه تعارض في بيانات الحضور</p>
                        <p className="text-[11px] text-amber-700">{conflictNotice.message}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleKeepLocalChanges}
                        className="px-3.5 py-1.5 rounded-xl font-bold bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-xs cursor-pointer"
                      >
                        الاحتفاظ بتعديلاتي
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyServerChanges}
                        className="px-3.5 py-1.5 rounded-xl font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        اعتماد بيانات الخادم
                      </button>
                    </div>
                  </div>
                )}

                {attendanceError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>{attendanceError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttendanceAttempt((a) => a + 1)}
                      className="px-3 py-1 rounded-xl bg-white border border-rose-300 text-rose-800 text-[11px] font-bold hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>إعادة المحاولة</span>
                    </button>
                  </div>
                )}

                {/* Roster List */}
                <div className="space-y-2.5">
                  {students.map((student, idx) => {
                    const status = attendanceState[student.enrollment_id] || 'present';
                    const isDirty = dirtyEnrollments.has(student.enrollment_id);
                    return (
                      <div
                        key={student.enrollment_id}
                        className={`flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-colors ${
                          isDirty
                            ? 'bg-amber-50/40 border-amber-200'
                            : 'bg-slate-50/70 hover:bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-sm text-slate-800">{student.name}</p>
                              {isDirty && (
                                <span className="w-2 h-2 rounded-full bg-amber-500" title="تعديل غير محفوظ" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 font-mono">
                              معرّف التلميذ: {student.student_code}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          {/* Notes Input */}
                          <input
                            type="text"
                            value={notesState[student.enrollment_id] || ''}
                            onChange={(e) => handleNoteChange(student.enrollment_id, e.target.value)}
                            placeholder="ملاحظة أو تبرير (اختياري)..."
                            className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all w-full sm:w-44"
                          />

                          {/* Status Buttons */}
                          <div className="flex items-center gap-1.5 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => handleAttendanceToggle(student.enrollment_id, 'present')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                status === 'present'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              حاضر
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAttendanceToggle(student.enrollment_id, 'late')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                status === 'late'
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              متأخر
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAttendanceToggle(student.enrollment_id, 'absent')}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                status === 'absent'
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              غائب
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAttendanceToggle(student.enrollment_id, 'excused')}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                status === 'excused'
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              معذور
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs flex items-center gap-2 flex-wrap">
                    {dirtyEnrollments.size > 0 && (
                      <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold">
                        <span>
                          مسودة محلية غير مرسلة ({dirtyEnrollments.size})
                          {attendanceLocalDraftAt ? ` • ${formatSyncTimestamp(attendanceLocalDraftAt)}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDiscardAttendanceDraft()}
                          className="underline text-amber-800 hover:text-amber-950 cursor-pointer"
                        >
                          تجاهل
                        </button>
                      </div>
                    )}
                    {isRecordedDay ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        سجل الحضور لهذا اليوم مثبت في المنظومة. يمكنك تعديل الحالات والضغط على حفظ لتحديثها.
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        هذا اليوم غير محفوظ بعد. اضغط على حفظ الحضور لتثبيته وإشعار أولياء التلاميذ الغائبين.
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="teacher-save-attendance-btn"
                    onClick={handleSaveAttendance}
                    disabled={savingAttendance || attendanceLoading || students.length === 0}
                    className="slush-btn w-full sm:w-auto px-6 py-2.5 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingAttendance ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جارٍ الحفظ...</span>
                      </>
                    ) : isOffline ? (
                      <>
                        <Clock className="w-4 h-4" />
                        <span>حفظ الحضور محلياً (في انتظار المزامنة)</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>حفظ الحضور ({students.length} تلميذ)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* 2. GRADES TAB */}
            {activeTab === 'grades' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      رصد الأعداد والتقييمات — {selectedSection?.level} ({selectedSection?.name})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {gradesWorkflowEnabled
                        ? 'الأعداد تُسجل من 20 (مع الكسور)، وتُحفظ كمسودة ثم تُرسَل للإدارة للمراجعة والاعتماد قبل نشرها للأولياء.'
                        : 'الأعداد تُسجل على 20 نقطة ضمن نظام الرصد المعتمد.'}
                    </p>
                  </div>

                  {gradesWorkflowEnabled && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleExportTeacherGrades('xlsx')}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-100 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExportTeacherGrades('csv')}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-200 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExportTeacherGrades('pdf')}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-100 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {!gradesWorkflowEnabled ? (
                  <div className="pt-2">
                    <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800 text-center space-y-1">
                      <p className="text-xs font-bold text-amber-800 dark:text-amber-200">
                        هذه الوظيفة غير متاحة حالياً
                      </p>
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        خدمة رصد وتثبيت الأعداد قيد الإعداد الإداري.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Form Inputs for Subject and Term */}
                    <div className="grid gap-3 sm:grid-cols-2 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">المادة التعليمية</label>
                        {assignedSubjects.length > 0 ? (
                          <select
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-purple-600"
                          >
                            {assignedSubjects.map((sub) => (
                              <option key={sub} value={sub}>
                                {sub}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            placeholder="مثل: الرياضيات، القراءة، الفرنسية..."
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-purple-600"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">الفترة / الثلاثي</label>
                        <select
                          value={term}
                          onChange={(e) => setTerm(e.target.value)}
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-purple-600"
                        >
                          <option value="t1">الثلاثي الأول (t1)</option>
                          <option value="t2">الثلاثي الثاني (t2)</option>
                          <option value="t3">الثلاثي الثالث (t3)</option>
                        </select>
                      </div>
                    </div>

                    {gradeConflictBanner && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                        <span>{gradeConflictBanner}</span>
                      </div>
                    )}

                    {gradeLocalDraftAt !== null && (
                      <div
                        data-testid="teacher-grade-local-draft-banner"
                        className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                          <div>
                            <p className="font-extrabold">
                              مسودة محلية غير مرسلة ({formatSyncTimestamp(gradeLocalDraftAt)})
                            </p>
                            <p className="text-[11px] text-amber-800">
                              مدخلاتك محفوظة بأمان على هذا الجهاز ولن تُرسَل تلقائياً عند عودة الاتصال — راجعها واضغط «حفظ كمسودة» أو «إرسال للإدارة» بنفسك.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDiscardGradesDraft()}
                          className="px-3 py-1 rounded-xl bg-white border border-amber-300 text-amber-900 text-[11px] font-bold hover:bg-amber-100 cursor-pointer"
                        >
                          تجاهل المسودة المحلية
                        </button>
                      </div>
                    )}

                    {/* Scores Input Table */}
                    {loadingGrades ? (
                      <div className="py-8 text-center text-xs font-semibold text-slate-400">
                        جاري تحميل الأعداد المسجلة...
                      </div>
                    ) : gradesError ? (
                      <ErrorState
                        title="تعذر تحميل أعداد هذا القسم"
                        message={gradesError}
                        onRetry={() => void loadSectionGrades()}
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {students.map((student, idx) => {
                          const existing = resultsByEnrollment[student.enrollment_id];
                          const isLocked =
                            Boolean(existing) &&
                            existing.status !== 'draft' &&
                            existing.status !== 'returned';
                          const canRecall =
                            existing?.status === 'submitted' && !existing.reviewed_at;
                          const rawVal = scoresState[student.enrollment_id] ?? '';
                          const numVal = Number(rawVal);
                          const hasInvalidVal =
                            rawVal.trim() !== '' &&
                            (Number.isNaN(numVal) || numVal < 0 || numVal > 20);

                          return (
                            <div
                              key={student.enrollment_id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50/70 rounded-2xl border border-slate-100"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <span className="w-6 h-6 text-slate-400 text-xs font-bold flex items-center justify-center">
                                    {idx + 1}
                                  </span>
                                  <span className="font-bold text-sm text-slate-800">{student.name}</span>
                                  {student.student_code && (
                                    <span className="text-[11px] text-slate-400" dir="ltr">
                                      {student.student_code}
                                    </span>
                                  )}
                                  {existing && (
                                    <span
                                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                                        existing.status === 'published'
                                          ? 'bg-emerald-50 text-emerald-700'
                                          : existing.status === 'submitted'
                                            ? 'bg-indigo-50 text-indigo-700'
                                            : existing.status === 'returned'
                                              ? 'bg-amber-50 text-amber-800'
                                              : existing.status === 'cancelled'
                                                ? 'bg-rose-50 text-rose-700'
                                                : 'bg-slate-200 text-slate-700'
                                      }`}
                                    >
                                      {formatGradeStatus(existing.status)}
                                    </span>
                                  )}
                                  {isLocked && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
                                      <Lock className="w-3 h-3" />
                                      مقفول
                                    </span>
                                  )}
                                </div>

                                {existing?.status === 'returned' && existing.return_reason && (
                                  <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1 mr-8">
                                    سبب الإرجاع من الإدارة: {existing.return_reason}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-center">
                                {canRecall && existing && (
                                  <button
                                    type="button"
                                    disabled={isOffline}
                                    onClick={() => void handleRecallGrade(existing.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>إلغاء الإرسال</span>
                                  </button>
                                )}
                                <input
                                  type="number"
                                  placeholder="/20"
                                  min="0"
                                  max="20"
                                  step="0.25"
                                  disabled={isLocked}
                                  value={rawVal}
                                  onChange={(e) => handleScoreChange(student.enrollment_id, e.target.value)}
                                  className={`w-24 p-2 rounded-xl font-black text-center text-sm outline-none border transition-colors ${
                                    isLocked
                                      ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                                      : hasInvalidVal
                                        ? 'bg-rose-50 border-rose-500 text-rose-700'
                                        : 'bg-white border-slate-200 text-purple-700 focus:border-purple-600'
                                  }`}
                                />
                                <span className="text-xs font-bold text-slate-400">/ 20</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Save Draft + Submit to Admin Bar */}
                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11px] text-slate-500">
                        تُسجل العلامات بين 0 و 20 (مع الكسور). لا تظهر للأولياء إلا بعد موافقة الإدارة ونشرها.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isOffline || savingGrades || submittingGrades || students.length === 0}
                          title={isOffline ? 'الحفظ للخادم معطّل أوفلاين — مسودتك محفوظة محلياً' : undefined}
                          onClick={() => void handleSaveGradesDraft()}
                          className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Save className="w-4 h-4" />
                          <span>{savingGrades ? 'جاري الحفظ...' : 'حفظ كمسودة'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isOffline || savingGrades || submittingGrades || students.length === 0}
                          title={isOffline ? 'الإرسال للإدارة معطّل في وضع عدم الاتصال' : undefined}
                          onClick={() => void handleSubmitGradesToAdmin()}
                          className="px-5 py-2.5 rounded-2xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                        >
                          <Send className="w-4 h-4" />
                          <span>{submittingGrades ? 'جاري الإرسال...' : 'إرسال للإدارة للمراجعة'}</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 3. HOMEWORK & ANNOUNCEMENT TAB */}
            {activeTab === 'homework' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      نشر واجب منزلي أو تنبيه — {selectedSection?.level} ({selectedSection?.name})
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      سيصل هذا الإعلان مباشرة لجميع أولياء أمور تلاميذ هذا القسم عبر لوحة التحكم وتطبيق الجوال.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      عنوان الواجب أو التنبيه
                    </label>
                    <input
                      type="text"
                      placeholder="مثل: واجب الرياضيات - تمارين الصفحة 45"
                      value={announcementTitle}
                      onChange={(e) => setAnnouncementTitle(e.target.value)}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-purple-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      تفاصيل الواجب أو نص التنبيه
                    </label>
                    <textarea
                      rows={5}
                      placeholder="اكتب هنا التوجيهات، أرقام التمارين، وتاريخ التسليم المطلوب من التلاميذ..."
                      value={announcementBody}
                      onChange={(e) => setAnnouncementBody(e.target.value)}
                      className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none focus:border-purple-600 resize-none"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="teacher-save-homework-btn"
                      onClick={handlePostAnnouncement}
                      disabled={savingAnnouncement}
                      className="slush-btn flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {savingAnnouncement ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          جاري الحفظ...
                        </>
                      ) : isOffline || editingLocalOpId ? (
                        <>
                          <Clock className="w-4 h-4" />
                          {editingHomeworkId || editingLocalOpId
                            ? 'حفظ التعديل محلياً (للمزامنة)'
                            : 'حفظ الواجب محلياً (في انتظار المزامنة)'}
                        </>
                      ) : editingHomeworkId ? (
                        <>
                          <Send className="w-4 h-4" />
                          حفظ التعديل
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          نشر الواجب للقسم وإشعار الأولياء
                        </>
                      )}
                    </button>
                    {(editingHomeworkId !== null || editingLocalOpId !== null) && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHomeworkId(null);
                          setEditingLocalOpId(null);
                          setAnnouncementTitle('');
                          setAnnouncementBody('');
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    )}
                  </div>

                  {(() => {
                    const sectionHwOps = allSyncItems.filter(
                      (op) =>
                        (op.operationType === 'homework_create' || op.operationType === 'homework_update') &&
                        op.sectionId === selectedSection?.id
                    );
                    if (sectionHwOps.length === 0) return null;
                    return (
                      <div data-testid="queued-homework-list" className="pt-4 border-t border-slate-100 space-y-2.5">
                        <h4 className="text-sm font-bold text-slate-800">الواجبات المحفوظة للمزامنة</h4>
                        {sectionHwOps.map((op) => {
                          const pTitle = String((op.payload as any)?.title || op.title);
                          const pDesc = String((op.payload as any)?.description || '');
                          const isSynced = op.status === 'synced';
                          const isFailed = op.status === 'failed';
                          return (
                            <div
                              key={op.clientOperationId}
                              data-testid={`queued-homework-item-${op.status}`}
                              className={`p-3 rounded-2xl border space-y-1.5 ${
                                isSynced
                                  ? 'bg-emerald-50 border-emerald-200'
                                  : isFailed
                                    ? 'bg-rose-50 border-rose-200'
                                    : 'bg-amber-50 border-amber-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-bold text-sm text-slate-900">{pTitle}</p>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                        isSynced
                                          ? 'bg-emerald-200/80 text-emerald-900'
                                          : isFailed
                                            ? 'bg-rose-200/80 text-rose-900'
                                            : 'bg-amber-200/80 text-amber-950'
                                      }`}
                                    >
                                      {isSynced
                                        ? `${SYNC_STATUS_LABELS.synced} • ${formatSyncTimestamp(op.syncedAt)}`
                                        : isFailed
                                          ? SYNC_STATUS_LABELS.failed
                                          : SYNC_STATUS_LABELS.pending}
                                    </span>
                                  </div>
                                  {pDesc && <p className="text-xs text-slate-600 mt-1">{pDesc}</p>}
                                  {isFailed && op.errorMessage && (
                                    <p className="text-[11px] font-bold text-rose-700 mt-1">
                                      سبب الفشل: {op.errorMessage}
                                    </p>
                                  )}
                                </div>
                                {!isSynced && op.operationType === 'homework_create' && (
                                  <button
                                    type="button"
                                    onClick={() => handleEditLocalHomework(op)}
                                    className="px-2.5 py-1 text-xs font-bold bg-white border border-amber-300 text-amber-900 rounded-lg hover:bg-amber-100 shrink-0 cursor-pointer"
                                  >
                                    تعديل محلياً
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <h4 className="text-sm font-bold text-slate-800">واجبات القسم (من الخادم)</h4>
                    {homeworkLoading ? (
                      <div className="text-xs text-slate-400">جاري التحميل...</div>
                    ) : homeworkError ? (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                          <span>{homeworkError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void fetchHomeworkList()}
                          className="px-3 py-1 rounded-xl bg-white border border-rose-300 text-rose-800 text-[11px] font-bold hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>إعادة المحاولة</span>
                        </button>
                      </div>
                    ) : homeworkList.length === 0 ? (
                      <div className="text-xs text-slate-400">لا توجد واجبات منشورة حالياً.</div>
                    ) : (
                      <div className="space-y-2.5">
                        {homeworkList.map((hw: any) => (
                          <div key={hw.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <p className="font-bold text-sm text-slate-800">{hw.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5">{hw.description}</p>
                                {hw.due_date && (
                                  <p className="text-[11px] text-slate-400 mt-1">تاريخ التسليم: {hw.due_date}</p>
                                )}
                              </div>
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleEditHomework(hw)}
                                  className="px-2.5 py-1 text-xs font-bold bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                                >
                                  تعديل
                                </button>
                                <button
                                  type="button"
                                  disabled={isOffline}
                                  onClick={() => void handleDeleteHomework(hw.id)}
                                  className="px-2.5 py-1 text-xs font-bold bg-rose-50 text-rose-700 rounded-lg hover:bg-rose-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  حذف
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* قسم صور السبورة والواجبات للقسم */}
                  <div className="pt-6 border-t border-slate-100 dark:border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Camera className="w-4 h-4 text-purple-600" />
                          <span>صور السبورة والواجبات ({sectionCaptures.length})</span>
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          الصور المرفوعة لهذا القسم فقط في السنة الحالية
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isOffline}
                        onClick={() => setIsCaptureModalOpen(true)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold text-xs hover:bg-purple-100 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>تصوير جديد</span>
                      </button>
                    </div>

                    {loadingCaptures ? (
                      <div className="text-xs text-slate-400 py-4 text-center">جاري تحميل صور القسم...</div>
                    ) : sectionCaptures.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 text-center space-y-1">
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                          لا توجد صور سبورة أو واجبات مرفوعة لهذا القسم بعد.
                        </p>
                        <p className="text-[11px] text-slate-400">
                          اضغط على «تصوير جديد» لالتقاط صورة للسبورة أو الواجب ومشاركتها مع أولياء التلاميذ.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {sectionCaptures.map((cap) => (
                          <div
                            key={cap.id}
                            onClick={() => setPreviewCapture(cap)}
                            className="group relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs hover:shadow-md transition cursor-pointer"
                          >
                            <div className="aspect-4/3 bg-slate-100 dark:bg-slate-900 overflow-hidden relative">
                              <img
                                src={cap.image_url}
                                alt={cap.title || cap.type_text}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                loading="lazy"
                              />
                              <div className="absolute top-2 right-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black text-white shadow-xs ${
                                    cap.type === 'whiteboard' ? 'bg-purple-600' : 'bg-blue-600'
                                  }`}
                                >
                                  {cap.type_text}
                                </span>
                              </div>
                            </div>
                            <div className="p-2.5">
                              <p className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate">
                                {cap.title || (cap.type === 'whiteboard' ? 'سبورة القسم' : 'واجب منزلي')}
                              </p>
                              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                                <span>{cap.created_at}</span>
                                <span>{formatBytes(cap.file_size)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* نافذة تصوير واجب / سبورة */}
      {selectedSection && (
        <SectionCaptureModal
          isOpen={isCaptureModalOpen}
          onClose={() => setIsCaptureModalOpen(false)}
          section={selectedSection}
          onSuccess={(newCap) => {
            setSectionCaptures((prev) => [newCap, ...prev]);
            setFeedbackMessage({
              type: 'success',
              text: `تم رفع صورة ${newCap.type_text} بنجاح لقسم ${selectedSection.name}.`,
            });
          }}
        />
      )}

      {/* نافذة عرض الصورة بالحجم الكامل (Lightbox) */}
      {previewCapture && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/80 backdrop-blur-xs"
          onClick={() => setPreviewCapture(null)}
          dir="rtl"
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl max-w-2xl w-full p-4 sm:p-5 shadow-2xl border border-slate-700 relative animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-xl text-xs font-black text-white ${
                    previewCapture.type === 'whiteboard' ? 'bg-purple-600' : 'bg-blue-600'
                  }`}
                >
                  {previewCapture.type_text}
                </span>
                <h3 className="font-black text-sm text-slate-900 dark:text-white">
                  {previewCapture.title || (previewCapture.type === 'whiteboard' ? 'سبورة القسم' : 'واجب منزلي')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCapture(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center max-h-[70vh]">
              <img
                src={previewCapture.image_url}
                alt={previewCapture.title || previewCapture.type_text}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3 mt-3 border-t border-slate-100 dark:border-slate-700">
              <span>تاريخ الإرسال: {previewCapture.created_at}</span>
              <span>حجم الملف: {formatBytes(previewCapture.file_size)}</span>
            </div>
          </div>
        </div>
      )}

      {pendingSectionSwitch && (
        <div
          data-testid="unsaved-section-switch-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-section-switch-title"
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs"
          onClick={cancelSectionSwitch}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-amber-200 dark:border-amber-700/60 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3
                  id="unsaved-section-switch-title"
                  className="text-base font-black text-slate-900 dark:text-white"
                >
                  توجد بيانات غير محفوظة في القسم الحالي
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  قبل الانتقال إلى القسم{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pendingSectionSwitch.section.level} ({pendingSectionSwitch.section.name})
                  </span>
                  ، لم تُحفظ بعد الإدخالات التالية:
                </p>
              </div>
            </div>

            <ul className="space-y-1.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-800/40 p-3 text-xs font-bold text-amber-900 dark:text-amber-200 list-disc list-inside">
              {pendingSectionSwitch.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              ملاحظة: عند المتابعة سيتم تجاهل الإدخالات غير المحفوظة في شاشة القسم الحالي، بينما تبقى العمليات المحفوظة في طابور المزامنة أوفلاين آمنة ولن تُحذف.
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                data-testid="unsaved-switch-confirm-btn"
                onClick={confirmSectionSwitch}
                className="px-4 py-2.5 rounded-2xl border border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-300 bg-rose-50/60 dark:bg-rose-950/30 hover:bg-rose-100 text-xs font-bold cursor-pointer"
              >
                تجاهل التعديلات والانتقال
              </button>
              <button
                type="button"
                data-testid="unsaved-switch-stay-btn"
                onClick={cancelSectionSwitch}
                className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black cursor-pointer shadow-sm"
              >
                البقاء في القسم الحالي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
