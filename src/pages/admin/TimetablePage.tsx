import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useVisibilityPolling } from '@/lib/networkState';
import adminService, {
  type MasterWeeklyResponse,
  type MasterWeeklySlot,
  type TimetableSlotPayload,
  type TeacherAssignmentPayload,
  type TodayScheduleResponse,
} from '@/services/adminService';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  User,
  Printer,
  X,
  Search,
  Filter,
  MapPin,
  AlertCircle,
  Eye,
  EyeOff,
  Users,
  CalendarX,
  Sparkles,
  Layers,
  BookOpen,
} from 'lucide-react';

export const ALL_DAYS_7 = [
  { id: 1, name: 'الاثنين' },
  { id: 2, name: 'الثلاثاء' },
  { id: 3, name: 'الأربعاء' },
  { id: 4, name: 'الخميس' },
  { id: 5, name: 'الجمعة' },
  { id: 6, name: 'السبت' },
  { id: 7, name: 'الأحد' },
];

export const DAYS_OF_WEEK = [
  { id: 1, name: 'الاثنين', short: 'ن' },
  { id: 2, name: 'الثلاثاء', short: 'ث' },
  { id: 3, name: 'الأربعاء', short: 'ر' },
  { id: 4, name: 'الخميس', short: 'خ' },
  { id: 5, name: 'الجمعة', short: 'ج' },
  { id: 6, name: 'السبت', short: 'س' },
];

export const STANDARD_SUBJECTS = [
  'عربية',
  'فرنسية',
  'رياضيات',
  'إيقاظ',
  'العلوم (رياضيات + إيقاظ)',
  'إنجليزية',
  'إعلامية',
  'ت.بدنية',
  'إسلامية + موسيقية',
  'تشكيلية + تكنولوجية',
  'ت.إسلامية +تشكيلية+موسيقية',
  'تاريخ + جغرافيا+مدنية',
  'علوم',
];

const PRESET_TIMES = [
  { start: '08:00', end: '10:00', label: '08:00 - 10:00' },
  { start: '10:00', end: '12:00', label: '10:00 - 12:00' },
  { start: '10:00', end: '13:00', label: '10:00 - 13:00' },
  { start: '12:00', end: '14:00', label: '12:00 - 14:00' },
  { start: '14:00', end: '16:00', label: '14:00 - 16:00' },
  { start: '15:00', end: '17:00', label: '15:00 - 17:00' },
];

interface ConflictItem {
  teacher: string;
  day: number;
  time: string;
  section1: string;
  section2: string;
}

export default function TimetablePage() {
  // ── Navigation Tab: 'today' (default) vs 'weekly' ──────────────────────────
  const [activeTab, setActiveTab] = useState<'today' | 'weekly'>('today');

  // ── Today's Schedule State ──────────────────────────────────────────────────
  const [todaySelectedDay, setTodaySelectedDay] = useState<number | null>(null);
  const [todayData, setTodayData] = useState<TodayScheduleResponse | null>(null);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayError, setTodayError] = useState<string | null>(null);
  const todayRequestIdRef = useRef(0);
  const [todaySearch, setTodaySearch] = useState('');

  // 0. Fetch today schedule with race-condition protection
  const fetchTodaySchedule = useCallback((dayId?: number) => {
    const currentReq = ++todayRequestIdRef.current;
    setTodayLoading(true);
    setTodayError(null);

    adminService
      .getTodaySchedule(dayId)
      .then((res) => {
        if (currentReq === todayRequestIdRef.current) {
          setTodayData(res);
          setTodaySelectedDay(res.day_of_week);
        }
      })
      .catch((err: unknown) => {
        if (currentReq === todayRequestIdRef.current) {
          const e = err as { response?: { data?: { message?: string } } };
          setTodayError(e?.response?.data?.message || 'تعذر تحميل جدول اليوم من الخادم.');
        }
      })
      .finally(() => {
        if (currentReq === todayRequestIdRef.current) {
          setTodayLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    fetchTodaySchedule();
  }, [fetchTodaySchedule]);

  const filteredTodaySections = useMemo(() => {
    if (!todayData?.sections) return [];
    if (!todaySearch.trim()) return todayData.sections;
    const q = todaySearch.trim().toLowerCase();
    return todayData.sections.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        (s.code && s.code.toLowerCase().includes(q)) ||
        s.slots.some(
          (sl) =>
            sl.subject.toLowerCase().includes(q) ||
            (sl.teacher_name && sl.teacher_name.toLowerCase().includes(q))
        )
    );
  }, [todayData, todaySearch]);

  const morningSectionsList = useMemo(() => {
    if (!todayData?.sections) return [];
    return todayData.sections
      .map((sec) => ({
        ...sec,
        morningSlots: sec.slots
          .filter((s) => s.start_time < '13:00')
          .sort((a, b) => a.start_time.localeCompare(b.start_time)),
      }))
      .filter((sec) => sec.morningSlots.length > 0)
      .sort((a, b) => {
        if (a.level_id !== b.level_id) return a.level_id - b.level_id;
        return a.name.localeCompare(b.name, 'ar');
      });
  }, [todayData]);

  const morningSlotsCount = useMemo(() => {
    return morningSectionsList.reduce((acc, sec) => acc + sec.morningSlots.length, 0);
  }, [morningSectionsList]);

  const afternoonSectionsList = useMemo(() => {
    if (!todayData?.sections) return [];
    return todayData.sections
      .map((sec) => ({
        ...sec,
        afternoonSlots: sec.slots
          .filter((s) => s.start_time >= '13:00')
          .sort((a, b) => a.start_time.localeCompare(b.start_time)),
      }))
      .filter((sec) => sec.afternoonSlots.length > 0)
      .sort((a, b) => {
        if (a.level_id !== b.level_id) return a.level_id - b.level_id;
        return a.name.localeCompare(b.name, 'ar');
      });
  }, [todayData]);

  const afternoonSlotsCount = useMemo(() => {
    return afternoonSectionsList.reduce((acc, sec) => acc + sec.afternoonSlots.length, 0);
  }, [afternoonSectionsList]);

  const [data, setData] = useState<MasterWeeklyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters & Selected Section
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [hideTeachersOnScreen, setHideTeachersOnScreen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // Teachers List for Assigning
  const [teachersList, setTeachersList] = useState<Array<{ id: number; name: string }>>([]);

  // Modals state
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<{
    id?: number;
    section_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    subject: string;
    employee_id?: number | null;
    room?: string | null;
  } | null>(null);

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState<{
    section_id: number;
    employee_id: number | '';
    subject: string;
  }>({
    section_id: 0,
    employee_id: '',
    subject: 'العلوم (رياضيات + إيقاظ)',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [slotToDelete, setSlotToDelete] = useState<{ id: number; desc: string } | null>(null);

  // 1. Fetch master weekly data
  const loadMasterWeekly = useCallback(async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const res = await adminService.getMasterWeekly();
      setData(res);
      setLastUpdated(new Date());
      setError(null);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string }; status?: number } };
      setError(e?.response?.data?.message || 'تعذر تحميل الجدول الأسبوعي للمنصة');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // 2. Fetch teachers list
  const loadTeachers = useCallback(async () => {
    try {
      const list = await adminService.getTeacherSectionsTeachers();
      setTeachersList(list);
    } catch (err) {
      console.warn('Could not load teachers list:', err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    void loadMasterWeekly(false);
    void loadTeachers();
  }, [loadMasterWeekly, loadTeachers]);

  // 3. Polling every 30 seconds (paused when hidden or offline)
  useVisibilityPolling(() => {
    void loadMasterWeekly(true);
  }, 30_000);

  // Auto-dismiss alert banners
  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(null), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  // 4. Filter sections (Exclude empty sections like "السنة الأولى هـ" with 0 slots)
  const activeSections = useMemo(() => {
    if (!data?.sections) return [];
    return data.sections.filter((sec) => {
      // Calculate total slots across all 6 days
      let totalSlots = 0;
      for (let day = 1; day <= 6; day++) {
        totalSlots += sec.days[String(day)]?.length || 0;
      }
      return totalSlots > 0;
    });
  }, [data]);

  // Available levels for dropdown filter
  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    activeSections.forEach((s) => set.add(s.level_name));
    return Array.from(set);
  }, [activeSections]);

  // Filtered sections according to user selections
  const displaySections = useMemo(() => {
    return activeSections.filter((sec) => {
      const matchLevel = selectedLevel === 'all' || sec.level_name === selectedLevel;
      const matchSearch =
        !searchQuery.trim() ||
        sec.name.includes(searchQuery) ||
        sec.level_name.includes(searchQuery) ||
        (sec.code && sec.code.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchLevel && matchSearch;
    });
  }, [activeSections, selectedLevel, searchQuery]);

  // 5. Conflict Detection Algorithm across all sections
  const detectedConflicts = useMemo(() => {
    const conflicts: ConflictItem[] = [];
    if (!data?.sections) return conflicts;

    // Build slot registry: [day -> Array<{ teacher, time, start, end, sectionName }>]
    for (let day = 1; day <= 6; day++) {
      const daySlots: Array<{
        slotId: number;
        teacher: string;
        start: string;
        end: string;
        sectionName: string;
      }> = [];

      data.sections.forEach((sec) => {
        const slots = sec.days[String(day)] || [];
        slots.forEach((s) => {
          if (s.teacher_name && s.teacher_name.trim()) {
            daySlots.push({
              slotId: s.id,
              teacher: s.teacher_name.trim(),
              start: s.start_time,
              end: s.end_time,
              sectionName: `${sec.level_name} ${sec.name}`,
            });
          }
        });
      });

      // Check overlaps between distinct slots with the same teacher
      for (let i = 0; i < daySlots.length; i++) {
        for (let j = i + 1; j < daySlots.length; j++) {
          const a = daySlots[i];
          const b = daySlots[j];
          if (a.teacher === b.teacher && a.sectionName !== b.sectionName) {
            // Overlapping condition: startA < endB && endA > startB
            if (a.start < b.end && a.end > b.start) {
              conflicts.push({
                teacher: a.teacher,
                day,
                time: `${a.start}-${a.end}`,
                section1: a.sectionName,
                section2: b.sectionName,
              });
            }
          }
        }
      }
    }
    return conflicts;
  }, [data]);

  // 6. Slot display merger: ensure teacher name appears strictly ONCE per cell
  const getCellDisplaySlots = (slots: MasterWeeklySlot[]) => {
    if (!slots || slots.length === 0) return [];

    // Group overlapping slots for the same teacher
    const result: Array<{
      id: number;
      start_time: string;
      end_time: string;
      subject: string;
      teacher_name: string | null;
      employee_id?: number | null;
      room: string | null;
      isConflict?: boolean;
    }> = [];

    const visitedIds = new Set<number>();

    slots.forEach((slot) => {
      if (visitedIds.has(slot.id)) return;

      // Find if there's another slot in the same section, day, and time with the same teacher
      const matchingSameTeacher = slots.filter(
        (s) =>
          s.id !== slot.id &&
          !visitedIds.has(s.id) &&
          s.start_time === slot.start_time &&
          s.end_time === slot.end_time &&
          s.teacher_name &&
          s.teacher_name === slot.teacher_name
      );

      if (matchingSameTeacher.length > 0) {
        // Merge subjects into one line
        const combinedSubjects = [slot.subject, ...matchingSameTeacher.map((m) => m.subject)]
          .filter((sub, idx, arr) => arr.indexOf(sub) === idx)
          .join(' + ');

        visitedIds.add(slot.id);
        matchingSameTeacher.forEach((m) => visitedIds.add(m.id));

        result.push({
          id: slot.id,
          start_time: slot.start_time,
          end_time: slot.end_time,
          subject: combinedSubjects,
          teacher_name: slot.teacher_name,
          employee_id: slot.employee_id,
          room: slot.room,
        });
      } else {
        visitedIds.add(slot.id);
        result.push(slot);
      }
    });

    return result;
  };

  // 7. Handlers: Create / Update Slot
  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot) return;

    setIsSaving(true);
    setError(null);
    try {
      const payload: TimetableSlotPayload = {
        section_id: editingSlot.section_id,
        day_of_week: Number(editingSlot.day_of_week),
        start_time: editingSlot.start_time,
        end_time: editingSlot.end_time,
        subject: editingSlot.subject.trim(),
        employee_id: editingSlot.employee_id ? Number(editingSlot.employee_id) : null,
        room: editingSlot.room?.trim() || null,
        academic_year_id: data?.academic_year_id,
      };

      if (editingSlot.id) {
        await adminService.updateTimetableSlot(editingSlot.id, payload);
        setSuccessMsg('تم تعديل الحصة ومزامنة الجدول فورياً بنجاح.');
      } else {
        await adminService.createTimetableSlot(payload);
        setSuccessMsg('تمت إضافة الحصة الجديدة بنجاح.');
      }

      setIsSlotModalOpen(false);
      setEditingSlot(null);
      await loadMasterWeekly(true);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'فشلت عملية حفظ الحصة.');
    } finally {
      setIsSaving(false);
    }
  };

  // 8. Handlers: Delete Slot
  const confirmDeleteSlot = async () => {
    if (!slotToDelete) return;
    setIsSaving(true);
    try {
      await adminService.deleteTimetableSlot(slotToDelete.id);
      setSuccessMsg('تم حذف الحصة بنجاح.');
      setSlotToDelete(null);
      await loadMasterWeekly(true);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || 'تعذر حذف الحصة.');
    } finally {
      setIsSaving(false);
    }
  };

  // 9. Handlers: Assign Teacher to Section
  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.section_id || !assignForm.employee_id) {
      setError('يرجى اختيار القسم والمعلم');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const payload: TeacherAssignmentPayload = {
        section_id: Number(assignForm.section_id),
        employee_id: Number(assignForm.employee_id),
        subject: assignForm.subject,
      };

      await adminService.assignTeacher(payload);
      setSuccessMsg('تم إسناد المعلم وتحديث حصص الجدول المقابلة وإشعار الأطراف بنجاح.');
      setIsAssignModalOpen(false);
      await loadMasterWeekly(true);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string; error?: string } } };
      setError(e?.response?.data?.error || e?.response?.data?.message || 'فشلت عملية الإسناد.');
    } finally {
      setIsSaving(false);
    }
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#1C1917] p-4 md:p-6 lg:p-8 font-sans transition-colors duration-200 print:bg-white print:p-0 print:m-0 print:min-h-0">
      {/* ── Official School Header for Print Only (بدون واجهة التطبيق) ── */}
      <div className="hidden print:block mb-1.5 pb-1 border-b-2 border-stone-800 text-stone-900" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="text-right leading-tight">
            <div className="font-bold text-[8.5pt] text-stone-800">الجمهورية التونسية — وزارة التربية</div>
            <div className="font-black text-[9.5pt] text-stone-900">مركّب العناية الخاصّ — سيدي بوزيد</div>
            <div className="text-[7.5pt] text-stone-600">المرحلة الابتدائية</div>
          </div>
          <div className="text-center leading-tight">
            <h1 className="text-[11pt] font-black text-stone-900 tracking-wide">
              {activeTab === 'today'
                ? `جدول حصص اليوم — يوم ${ALL_DAYS_7.find((d) => d.id === (todaySelectedDay || todayData?.day_of_week))?.name || todayData?.day_name || ''}`
                : selectedLevel === 'all'
                ? 'الجداول الدراسية الأسبوعية لكافة الأقسام'
                : `جدول أوقات: ${selectedLevel}`}
            </h1>
            <p className="text-[8.5pt] font-bold text-stone-700 mt-0.5">
              السنة الدراسية: {todayData?.academic_year || data?.academic_year || '2026-2027'}
              {activeTab === 'weekly' && selectedDay !== 'all' && ` — يوم ${DAYS_OF_WEEK.find((d) => d.id === selectedDay)?.name}`}
            </p>
          </div>
          <div className="text-left text-[7.5pt] text-stone-600 leading-tight">
            <div>تاريخ الاستخراج: {new Date().toLocaleDateString('ar-TN')}</div>
            <div className="font-bold text-stone-800">وثيقة رسمية للإدارة</div>
          </div>
        </div>
      </div>

      {/* ── Header ── */}
      <header className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#E7E5E4] print:hidden">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EA580C]/10 border border-[#EA580C]/20 flex items-center justify-center text-[#EA580C] shadow-sm">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#1C1917]">
                الجداول الدراسية الأسبوعية
              </h1>
              <p className="text-sm text-[#57534E] mt-0.5">
                إدارة كاملة للحصص والإسنادات — مزامنة فورية مع المنصة المركزية ({data?.academic_year || '2026-2027'})
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher Tabs & Global Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Switcher Tabs */}
          <div className="inline-flex p-1 bg-stone-200/60 rounded-2xl border border-stone-300/80 shadow-xs">
            <button
              onClick={() => setActiveTab('today')}
              className={`flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'today'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>جدول اليوم</span>
            </button>
            <button
              onClick={() => setActiveTab('weekly')}
              className={`flex items-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'weekly'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>الجدول الأسبوعي الشامل</span>
            </button>
          </div>

          {/* Manual Refresh */}
          <button
            onClick={() => {
              if (activeTab === 'today') {
                fetchTodaySchedule(todaySelectedDay || undefined);
              } else {
                void loadMasterWeekly(false);
              }
            }}
            disabled={activeTab === 'today' ? todayLoading : refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl border border-[#1C1917]/20 bg-white hover:bg-[#FFF7ED] text-[#1C1917] shadow-sm transition-all cursor-pointer"
            title="تحديث فوري للجدول"
          >
            <RefreshCw className={`w-4 h-4 text-[#EA580C] ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">تحديث</span>
          </button>

          {/* Toggle Teacher Names on Screen */}
          <button
            onClick={() => setHideTeachersOnScreen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl border border-[#1C1917]/20 bg-white hover:bg-[#FFF7ED] text-[#1C1917] shadow-sm transition-all"
            title="إظهار أو إخفاء أسماء الأساتذة على الشاشة"
          >
            {hideTeachersOnScreen ? <EyeOff className="w-4 h-4 text-[#57534E]" /> : <Eye className="w-4 h-4 text-[#EA580C]" />}
            <span className="hidden sm:inline">{hideTeachersOnScreen ? 'إظهار الأساتذة' : 'إخفاء الأساتذة'}</span>
          </button>

          {/* Quick Assign Teacher Modal */}
          <button
            onClick={() => {
              setAssignForm({
                section_id: activeSections[0]?.id || 0,
                employee_id: teachersList[0]?.id || '',
                subject: 'العلوم (رياضيات + إيقاظ)',
              });
              setIsAssignModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-white border border-[#1C1917]/20 hover:bg-[#FFF7ED] text-[#1C1917] shadow-sm transition-all"
          >
            <Users className="w-4 h-4 text-[#EA580C]" />
            <span>إسناد معلّم لقسم</span>
          </button>

          {/* Add Slot Button */}
          <button
            onClick={() => {
              setEditingSlot({
                section_id: activeSections[0]?.id || 0,
                day_of_week: 1,
                start_time: '08:00',
                end_time: '10:00',
                subject: 'عربية',
                employee_id: null,
                room: '',
              });
              setIsSlotModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة حصة</span>
          </button>

          {/* Print A4 Button */}
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-[#FDE047]" />
            <span>طباعة A4</span>
          </button>
        </div>
      </header>

      {/* ── Status Alerts ── */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-center justify-between shadow-sm animate-fade-in print:hidden">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="p-1 hover:bg-red-100 rounded-lg text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between shadow-sm animate-fade-in print:hidden">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-medium">{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="p-1 hover:bg-emerald-100 rounded-lg text-emerald-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: جدول اليوم للإدارة (Today's Schedule - Default)                     */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'today' && (
        <>
        <div className="space-y-6 print:hidden">
          {/* Day of Week Selector */}
          <div className="bg-white border border-stone-300 rounded-3xl p-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 px-1">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
                اختر اليوم لعرض حصص الأقسام:
              </span>
              {todayData?.today_iso && (
                <span className="text-xs text-stone-500 font-medium">
                  اليوم بتوقيت تونس: <strong className="text-stone-800">{ALL_DAYS_7.find(d => d.id === todayData.today_iso)?.name}</strong>
                  {todayData.academic_year && <span> — السنة: <strong className="text-stone-800">{todayData.academic_year}</strong></span>}
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {ALL_DAYS_7.map((day) => {
                const isSelected = todaySelectedDay === day.id;
                const isActualToday = todayData?.today_iso === day.id;
                return (
                  <button
                    key={day.id}
                    onClick={() => {
                      setTodaySelectedDay(day.id);
                      fetchTodaySchedule(day.id);
                    }}
                    className={`relative py-3 px-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                      isSelected
                        ? 'bg-[#EA580C] text-white shadow-md'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    <span>{day.name}</span>
                    {isActualToday && (
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        اليوم
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Stats Bar */}
          <div className="bg-white border border-stone-300 rounded-3xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-3" />
              <input
                type="text"
                value={todaySearch}
                onChange={(e) => setTodaySearch(e.target.value)}
                placeholder="بحث عن قسم أو مادة أو أستاذ..."
                className="w-full pl-3 pr-9 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none focus:border-[#EA580C]"
              />
              {todaySearch && (
                <button
                  onClick={() => setTodaySearch('')}
                  className="absolute left-3 top-2.5 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold text-stone-600 self-stretch sm:self-auto justify-between sm:justify-end">
              <span className="bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200">
                الأقسام: <strong className="text-stone-900">{filteredTodaySections.length}</strong> قسم
              </span>
              <span className="bg-stone-100 px-3 py-1.5 rounded-xl border border-stone-200">
                إجمالي الحصص: <strong className="text-[#EA580C]">{todayData?.total_slots || 0}</strong> حصة
              </span>
            </div>
          </div>

          {/* Today Schedule Cards Grid */}
          {todayLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
              <div className="h-44 bg-stone-200 rounded-3xl" />
              <div className="h-44 bg-stone-200 rounded-3xl" />
              <div className="h-44 bg-stone-200 rounded-3xl" />
            </div>
          ) : todayError ? (
            <div className="p-8 text-center bg-red-50 border border-red-200 rounded-3xl text-red-700">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
              <p className="text-sm font-bold">{todayError}</p>
              <button
                onClick={() => fetchTodaySchedule(todaySelectedDay || undefined)}
                className="mt-3 px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : filteredTodaySections.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTodaySections.map((section) => (
                <div
                  key={section.id}
                  className="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs flex flex-col justify-between hover:border-stone-400 transition-all"
                >
                  <div>
                    {/* Section Card Header */}
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-stone-100">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-2xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center font-bold">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-stone-900">
                            {section.full_name}
                          </h3>
                          <span className="text-[10px] text-stone-400 font-mono font-bold">
                            {section.code || section.name}
                          </span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 text-stone-700 border border-stone-200">
                        {section.slots.length} {section.slots.length === 1 ? 'حصة' : 'حصص'}
                      </span>
                    </div>

                    {/* Section Slots (Grouped & Ordered Chronologically) */}
                    <div className="space-y-2">
                      {section.slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="p-3 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                              <span>{slot.subject}</span>
                            </span>
                            <span
                              className="text-[11px] font-mono font-bold text-stone-700 flex items-center gap-1 bg-white px-2 py-0.5 rounded-lg border border-stone-200"
                              dir="ltr"
                            >
                              <Clock className="w-3 h-3 text-stone-400" />
                              <span>{slot.start_time} - {slot.end_time}</span>
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-stone-500 pt-0.5">
                            <span className="flex items-center gap-1 font-medium text-stone-700">
                              <User className="w-3 h-3 text-stone-400" />
                              <span>{slot.teacher_name || 'بدون معلم مسند'}</span>
                            </span>

                            {slot.room && (
                              <span className="flex items-center gap-1 text-amber-600">
                                <MapPin className="w-3 h-3" />
                                <span>{slot.room}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-16 text-center bg-white rounded-3xl border border-stone-200 shadow-xs space-y-3">
              <CalendarX className="w-14 h-14 mx-auto text-stone-300" />
              <h3 className="text-base font-black text-stone-700">لا توجد حصص في هذا اليوم</h3>
              <p className="text-xs text-stone-400 max-w-sm mx-auto">
                {todaySearch
                  ? 'لا توجد نتائج مطابقة لبحثك في حصص هذا اليوم.'
                  : `لا توجد أي حصص تدريسية مسجلة ليوم ${ALL_DAYS_7.find(d => d.id === todaySelectedDay)?.name || ''} لكافة الأقسام.`}
              </p>
            </div>
          )}
        </div>

        {/* ── Official Print Layout for Today's Schedule (A4 Portrait Single Page) ── */}
        <div className="hidden print:block w-full text-stone-900" dir="rtl">
          {(!todayData || todayData.total_slots === 0 || todayData.sections.length === 0) ? (
            <div className="py-12 text-center border border-dashed border-stone-400 rounded-lg my-6">
              <h2 className="text-sm font-black text-stone-800">لا توجد حصص في هذا اليوم</h2>
              <p className="text-[9pt] text-stone-500 mt-1">
                يوم {ALL_DAYS_7.find((d) => d.id === (todaySelectedDay || todayData?.day_of_week))?.name || todayData?.day_name || ''} — لا توجد أي حصص تدريسية مسجلة.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {/* 1. الحصص الصباحية */}
              <div>
                <div className="flex items-center justify-between bg-stone-100 border border-stone-800 px-2 py-0.5 text-[7.5pt] font-black text-stone-900 leading-tight">
                  <span>الحصص الصباحية (قبل 13:00)</span>
                  <span className="font-semibold text-[6.5pt] text-stone-700">
                    {morningSectionsList.length} أقسام — {morningSlotsCount} حصة
                  </span>
                </div>

                {morningSectionsList.length > 0 ? (
                  <table className="w-full border-collapse border border-stone-800 text-[6.5pt] leading-tight">
                    <tbody>
                      {morningSectionsList.map((sec, idx) => {
                        const isLastOfLevel =
                          idx < morningSectionsList.length - 1 &&
                          morningSectionsList[idx + 1].level_id !== sec.level_id;
                        return (
                          <tr
                            key={sec.id}
                            className={`break-inside-avoid ${
                              isLastOfLevel
                                ? 'border-b-2 border-stone-800'
                                : 'border-b border-stone-300'
                            }`}
                          >
                            <td className="w-[82px] font-bold bg-stone-50 px-1.5 py-[1px] border-l-2 border-stone-800 text-right whitespace-nowrap text-stone-900">
                              {sec.full_name}
                            </td>
                            <td className="px-1 py-[1px] bg-white">
                              <div className="flex items-center flex-wrap">
                                {sec.morningSlots.map((slot) => (
                                  <div
                                    key={slot.id}
                                    className="inline-flex items-center gap-1.5 px-2 py-[0.5px] border-l-2 border-stone-800 last:border-l-0 whitespace-nowrap"
                                  >
                                    {/* التوقيت تحت بعض */}
                                    <div
                                      className="flex flex-col text-[5.8pt] font-mono font-bold leading-[1.0] text-stone-800 text-center select-none"
                                      dir="ltr"
                                    >
                                      <span>{slot.start_time}</span>
                                      <span>{slot.end_time}</span>
                                    </div>

                                    {/* اسم المادة */}
                                    <span className="font-bold text-stone-950 text-[6.8pt]">{slot.subject}</span>

                                    {/* خانة القاعة (فارغة حالياً) */}
                                    <span className="inline-flex items-center gap-0.5 text-[5.5pt] text-stone-500">
                                      <span className="text-stone-400 text-[5pt]">قاعة:</span>
                                      <span className="inline-block border border-stone-400 rounded w-6 h-[12px] text-center leading-[12px] text-stone-800 bg-white">
                                        {slot.room || ''}
                                      </span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-0.5 text-center text-[6.5pt] text-stone-500 border border-dashed border-stone-300">
                    لا توجد حصص صباحية في هذا اليوم
                  </div>
                )}
              </div>

              {/* 2. الحصص المسائية */}
              <div className="mt-1">
                <div className="flex items-center justify-between bg-stone-100 border border-stone-800 px-2 py-0.5 text-[7.5pt] font-black text-stone-900 leading-tight">
                  <span>الحصص المسائية (من 13:00 فما فوق)</span>
                  {afternoonSectionsList.length > 0 ? (
                    <span className="font-semibold text-[6.5pt] text-stone-700">
                      {afternoonSectionsList.length} أقسام — {afternoonSlotsCount} حصة
                    </span>
                  ) : (
                    <span className="font-semibold text-[6.5pt] text-stone-500">
                      لا توجد حصص مسائية
                    </span>
                  )}
                </div>

                {afternoonSectionsList.length > 0 ? (
                  <table className="w-full border-collapse border border-stone-800 text-[6.5pt] leading-tight">
                    <tbody>
                      {afternoonSectionsList.map((sec, idx) => {
                        const isLastOfLevel =
                          idx < afternoonSectionsList.length - 1 &&
                          afternoonSectionsList[idx + 1].level_id !== sec.level_id;
                        return (
                          <tr
                            key={sec.id}
                            className={`break-inside-avoid ${
                              isLastOfLevel
                                ? 'border-b-2 border-stone-800'
                                : 'border-b border-stone-300'
                            }`}
                          >
                            <td className="w-[82px] font-bold bg-stone-50 px-1.5 py-[1px] border-l-2 border-stone-800 text-right whitespace-nowrap text-stone-900">
                              {sec.full_name}
                            </td>
                            <td className="px-1 py-[1px] bg-white">
                              <div className="flex items-center flex-wrap">
                                {sec.afternoonSlots.map((slot) => (
                                  <div
                                    key={slot.id}
                                    className="inline-flex items-center gap-1.5 px-2 py-[0.5px] border-l-2 border-stone-800 last:border-l-0 whitespace-nowrap"
                                  >
                                    {/* التوقيت تحت بعض */}
                                    <div
                                      className="flex flex-col text-[5.8pt] font-mono font-bold leading-[1.0] text-stone-800 text-center select-none"
                                      dir="ltr"
                                    >
                                      <span>{slot.start_time}</span>
                                      <span>{slot.end_time}</span>
                                    </div>

                                    {/* اسم المادة */}
                                    <span className="font-bold text-stone-950 text-[6.8pt]">{slot.subject}</span>

                                    {/* خانة القاعة (فارغة حالياً) */}
                                    <span className="inline-flex items-center gap-0.5 text-[5.5pt] text-stone-500">
                                      <span className="text-stone-400 text-[5pt]">قاعة:</span>
                                      <span className="inline-block border border-stone-400 rounded w-6 h-[12px] text-center leading-[12px] text-stone-800 bg-white">
                                        {slot.room || ''}
                                      </span>
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-0.5 text-center text-[6.5pt] text-stone-500 border border-dashed border-stone-300">
                    لا توجد حصص مسائية في هذا اليوم
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: الجدول الأسبوعي الشامل (Existing Master Weekly View)               */}
      {/* ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'weekly' && (
        <>
          {/* ── Conflict Alert Banner ── */}
      {detectedConflicts.length > 0 && (
        <div className="mb-6 p-4 rounded-3xl bg-[#FFF7ED] border border-[#EA580C]/30 shadow-sm print:hidden">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-[#EA580C]/20 text-[#EA580C] shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-[#1C1917] flex items-center gap-2">
                <span>تم اكتشاف {detectedConflicts.length} تعارض(ات) في تواقيت المعلمين بين الأقسام:</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#EA580C] text-white">تنبيه ذكي</span>
              </h3>
              <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {detectedConflicts.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-white border border-[#EA580C]/20 text-xs text-[#57534E]"
                  >
                    <span className="font-bold text-[#1C1917]">{c.teacher}</span> (يوم {DAYS_OF_WEEK.find((d) => d.id === c.day)?.name} {c.time})
                    <div className="mt-1 text-[#EA580C] font-medium flex items-center gap-1.5">
                      <span>{c.section1}</span>
                      <span>⚡</span>
                      <span>{c.section2}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Filters & Search Bar ── */}
      <div className="mb-6 bg-white border border-stone-300 rounded-3xl p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Level Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-stone-600" />
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="text-sm bg-white border border-stone-300 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-stone-400/20 focus:border-stone-500 text-stone-900 font-medium shadow-xs"
            >
              <option value="all">كافة المستويات ({activeSections.length} قسم)</option>
              {availableLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Day Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600 font-bold">اليوم:</span>
            <div className="inline-flex rounded-xl bg-white border border-stone-300 p-0.5 shadow-xs">
              <button
                onClick={() => setSelectedDay('all')}
                className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-colors ${
                  selectedDay === 'all' ? 'bg-[#EA580C] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                الكل
              </button>
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDay(d.id)}
                  className={`px-2 py-1 text-xs rounded-lg font-bold transition-colors ${
                    selectedDay === d.id ? 'bg-[#EA580C] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  {d.short}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-stone-500 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="بحث عن قسم..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-3 pr-9 py-2 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-400/20 focus:border-stone-500 text-stone-900 placeholder:text-stone-500 shadow-xs font-medium"
          />
        </div>
      </div>

      {/* ── Main Master Timetable Display ── */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="inline-block p-4 rounded-3xl bg-white border border-[#E7E5E4] shadow-sm mb-4">
            <RefreshCw className="w-8 h-8 text-[#EA580C] animate-spin mx-auto" />
          </div>
          <p className="text-base font-semibold text-[#1C1917]">جاري تحميل الجداول الدراسية...</p>
          <p className="text-xs text-[#57534E] mt-1">يتم استيراد الحصص الأسبوعية لكافة الأقسام والمدرسين</p>
        </div>
      ) : displaySections.length === 0 ? (
        <div className="py-20 text-center bg-white border border-[#E7E5E4] rounded-3xl p-8">
          <Calendar className="w-12 h-12 text-[#57534E]/40 mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#1C1917]">لا توجد جداول مطابقة للبحث</h3>
          <p className="text-xs text-[#57534E] mt-1">جرب تغيير فلتر المستوى أو مسح حقل البحث</p>
        </div>
      ) : (
        <div className="space-y-8 print:space-y-3">
          {displaySections.map((section) => {
            return (
              <div
                key={section.id}
                className="bg-white border border-[#1C1917]/15 rounded-3xl p-5 shadow-sm hover:shadow-md transition-shadow duration-200 page-break-inside-avoid print:p-2.5 print:rounded-lg print:border-black print:shadow-none"
              >
                {/* Section Header */}
                <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[#E7E5E4] print:pb-1.5 print:mb-2 print:border-stone-400">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF7ED] border border-[#EA580C]/20 flex items-center justify-center font-bold text-sm text-[#EA580C] print:w-7 print:h-7 print:text-xs">
                      {section.name}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#1C1917] flex items-center gap-2 print:text-sm">
                        <span>{section.level_name} — قسم {section.name}</span>
                        {section.code && (
                          <span className="text-xs font-mono font-normal px-2 py-0.5 rounded-md bg-[#FFFBF5] border border-[#E7E5E4] text-[#57534E] print:hidden">
                            {section.code}
                          </span>
                        )}
                      </h2>
                    </div>
                  </div>

                  {/* Add Slot Quick Button for this section */}
                  <button
                    onClick={() => {
                      setEditingSlot({
                        section_id: section.id,
                        day_of_week: selectedDay === 'all' ? 1 : Number(selectedDay),
                        start_time: '08:00',
                        end_time: '10:00',
                        subject: 'عربية',
                        employee_id: null,
                        room: '',
                      });
                      setIsSlotModalOpen(true);
                    }}
                    className="print:hidden text-xs font-semibold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E7E5E4] hover:border-[#EA580C] hover:bg-[#FFF7ED] text-[#1C1917] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>إضافة حصة للقسم</span>
                  </button>
                </div>

                {/* Days Grid (6 Days) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 print:grid-cols-6 print:gap-1.5">
                  {DAYS_OF_WEEK.filter((d) => selectedDay === 'all' || selectedDay === d.id).map((day) => {
                    const rawSlots = section.days[String(day.id)] || [];
                    const displaySlots = getCellDisplaySlots(rawSlots);

                    return (
                      <div
                        key={day.id}
                        className="rounded-2xl border border-[#E7E5E4] bg-[#FFFBF5] p-3 flex flex-col min-h-[140px] print:bg-white print:border-stone-300 print:rounded-md print:p-1.5 print:min-h-0"
                      >
                        {/* Day Title */}
                        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E7E5E4]/80 gap-1 print:pb-1 print:mb-1 print:border-stone-300">
                          <span className="text-xs font-bold text-[#1C1917] truncate print:text-[10px]">{day.name}</span>
                          <span className="text-[10px] text-[#57534E] font-medium px-1.5 py-0.5 rounded-md bg-white border border-[#E7E5E4] shrink-0 whitespace-nowrap print:text-[8px] print:px-1 print:py-0">
                            {displaySlots.length} حصص
                          </span>
                        </div>

                        {/* Slots list */}
                        {displaySlots.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center text-[11px] text-[#57534E]/50 italic print:text-[9px]">
                            راحة
                          </div>
                        ) : (
                          <div className="space-y-2 flex-1 print:space-y-1">
                            {displaySlots.map((slot) => {
                              return (
                                <div
                                  key={slot.id}
                                  className="group relative p-2.5 rounded-xl bg-white border border-[#E7E5E4] hover:border-[#EA580C]/40 shadow-xs transition-all print:p-1 print:border-stone-200 print:rounded print:shadow-none"
                                >
                                  {/* Slot Time */}
                                  <div className="flex items-center justify-between text-[11px] font-mono font-medium text-[#57534E] pb-1 border-b border-[#F5F5F4] whitespace-nowrap print:text-[9px] print:text-stone-800 print:pb-0.5">
                                    <span className="flex items-center gap-1 shrink-0">
                                      <Clock className="w-3 h-3 text-[#EA580C] print:hidden" />
                                      <span>{slot.start_time} - {slot.end_time}</span>
                                    </span>

                                    {/* Action buttons (Visible on hover on screen) */}
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 print:hidden">
                                      <button
                                        onClick={() => {
                                          setEditingSlot({
                                            id: slot.id,
                                            section_id: section.id,
                                            day_of_week: day.id,
                                            start_time: slot.start_time,
                                            end_time: slot.end_time,
                                            subject: slot.subject,
                                            employee_id: slot.employee_id,
                                            room: slot.room,
                                          });
                                          setIsSlotModalOpen(true);
                                        }}
                                        className="p-1 text-[#57534E] hover:text-[#EA580C] hover:bg-[#FFF7ED] rounded"
                                        title="تعديل الحصة"
                                      >
                                        <Edit2 className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() =>
                                          setSlotToDelete({
                                            id: slot.id,
                                            desc: `${section.level_name} ${section.name} - ${slot.subject} (${slot.start_time}-${slot.end_time})`,
                                          })
                                        }
                                        className="p-1 text-[#57534E] hover:text-red-600 hover:bg-red-50 rounded"
                                        title="حذف الحصة"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Subject */}
                                  <div className="mt-1.5 text-xs font-bold text-[#1C1917] truncate print:text-[10px] print:mt-0.5 print:text-black" title={slot.subject}>
                                    {slot.subject}
                                  </div>

                                  {/* Teacher Name — strictly once per cell */}
                                  {!hideTeachersOnScreen && (
                                    <div
                                      className={`mt-1 text-[11px] flex items-center gap-1.5 truncate print:text-[9.5px] print:mt-0.5 ${
                                        slot.teacher_name
                                          ? 'text-[#EA580C] print:text-stone-900 font-medium'
                                          : 'text-[#57534E]/60 print:text-stone-500 italic'
                                      }`}
                                    >
                                      <User className="w-3 h-3 shrink-0 print:hidden" />
                                      <span className="truncate">{slot.teacher_name || 'بدون أستاذ'}</span>
                                    </div>
                                  )}

                                  {/* Room info if present */}
                                  {slot.room && (
                                    <div className="mt-0.5 text-[10px] text-[#57534E] flex items-center gap-1">
                                      <MapPin className="w-2.5 h-2.5 text-[#57534E]/70" />
                                      <span>قاعة {slot.room}</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* ── Footer ── */}
      <footer className="mt-12 text-center text-xs text-[#57534E] pb-6 border-t border-[#E7E5E4] pt-6 print:hidden">
        مجمع لا بروفيدانس — آخر مزامنة تلقائية: {lastUpdated.toLocaleTimeString('ar-TN')} (تحديث تلقائي كل 30 ثانية)
      </footer>

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: إضافة / تعديل حصة
          ═══════════════════════════════════════════════════════════════════ */}
      {isSlotModalOpen && editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in print:hidden">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#1C1917]/20 p-6 shadow-xl animate-scale-in">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E7E5E4]">
              <h3 className="text-base font-bold text-[#1C1917] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#EA580C]" />
                <span>{editingSlot.id ? 'تعديل حصة دراسية' : 'إضافة حصة دراسية جديدة'}</span>
              </h3>
              <button
                onClick={() => {
                  setIsSlotModalOpen(false);
                  setEditingSlot(null);
                }}
                className="p-1 rounded-lg text-[#57534E] hover:bg-[#F5F5F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4">
              {/* Section selection */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">القسم:</label>
                <select
                  value={editingSlot.section_id}
                  onChange={(e) => setEditingSlot({ ...editingSlot, section_id: Number(e.target.value) })}
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                >
                  {activeSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level_name} — قسم {sec.name} ({sec.code || ''})
                    </option>
                  ))}
                </select>
              </div>

              {/* Day selection */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">يوم الأسبوع:</label>
                <select
                  value={editingSlot.day_of_week}
                  onChange={(e) => setEditingSlot({ ...editingSlot, day_of_week: Number(e.target.value) })}
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Time selection */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">وقت البداية:</label>
                  <input
                    type="time"
                    value={editingSlot.start_time}
                    onChange={(e) => setEditingSlot({ ...editingSlot, start_time: e.target.value })}
                    className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1917] mb-1">وقت النهاية:</label>
                  <input
                    type="time"
                    value={editingSlot.end_time}
                    onChange={(e) => setEditingSlot({ ...editingSlot, end_time: e.target.value })}
                    className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 font-mono"
                    required
                  />
                </div>
              </div>

              {/* Quick Preset Times buttons */}
              <div>
                <span className="block text-[11px] text-[#57534E] mb-1">أوقات شائعة سريعة:</span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_TIMES.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEditingSlot({ ...editingSlot, start_time: p.start, end_time: p.end })}
                      className="text-[11px] px-2 py-0.5 rounded-lg border border-[#E7E5E4] bg-[#FFFBF5] hover:bg-[#FFF7ED] hover:border-[#EA580C] text-[#57534E]"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">المادة الدراسية:</label>
                <input
                  type="text"
                  list="subjects-list"
                  value={editingSlot.subject}
                  onChange={(e) => setEditingSlot({ ...editingSlot, subject: e.target.value })}
                  placeholder="مثال: عربية، فرنسية، رياضيات..."
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                />
                <datalist id="subjects-list">
                  {STANDARD_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub} />
                  ))}
                </datalist>
              </div>

              {/* Teacher (Optional / from list) */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">المعلّم المكلّف بالحصة:</label>
                <select
                  value={editingSlot.employee_id || ''}
                  onChange={(e) =>
                    setEditingSlot({
                      ...editingSlot,
                      employee_id: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                >
                  <option value="">-- بدون أستاذ مكلّف حالياً --</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-[#57534E] mt-1">
                  * ملاحظة: يمكنك تركها بدون معلّم، وسيتم ربط المعلم تلقائياً عند إسناد مادة القسم له.
                </p>
              </div>

              {/* Room (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">القاعة (اختياري):</label>
                <input
                  type="text"
                  value={editingSlot.room || ''}
                  onChange={(e) => setEditingSlot({ ...editingSlot, room: e.target.value })}
                  placeholder="مثال: 101 أو قاعة الموسيقى"
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#E7E5E4]">
                <button
                  type="button"
                  onClick={() => {
                    setIsSlotModalOpen(false);
                    setEditingSlot(null);
                  }}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-[#E7E5E4] hover:bg-[#F5F5F4] text-[#57534E]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-sm flex items-center gap-2"
                >
                  {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>حفظ الحصة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: إسناد معلم لقسم
          ═══════════════════════════════════════════════════════════════════ */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in print:hidden">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#1C1917]/20 p-6 shadow-xl animate-scale-in">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E7E5E4]">
              <h3 className="text-base font-bold text-[#1C1917] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#EA580C]" />
                <span>إسناد معلّم لقسم ومادة</span>
              </h3>
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="p-1 rounded-lg text-[#57534E] hover:bg-[#F5F5F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAssignTeacher} className="space-y-4">
              {/* Teacher select */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">المعلّم:</label>
                <select
                  value={assignForm.employee_id}
                  onChange={(e) => setAssignForm({ ...assignForm, employee_id: Number(e.target.value) })}
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                >
                  <option value="">-- اختر المعلّم --</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Section select */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">القسم المستهدف:</label>
                <select
                  value={assignForm.section_id}
                  onChange={(e) => setAssignForm({ ...assignForm, section_id: Number(e.target.value) })}
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                >
                  {activeSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.level_name} — قسم {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject select */}
              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1">المادة المسندة:</label>
                <select
                  value={assignForm.subject}
                  onChange={(e) => setAssignForm({ ...assignForm, subject: e.target.value })}
                  className="w-full text-sm bg-[#FFFBF5] border border-[#E7E5E4] rounded-xl px-3 py-2 text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
                  required
                >
                  <option value="العلوم (رياضيات + إيقاظ)">★ العلوم (رياضيات + إيقاظ معاً - موصى به)</option>
                  <option value="عربية">عربية</option>
                  <option value="فرنسية">فرنسية</option>
                  <option value="رياضيات">رياضيات (منفردة)</option>
                  <option value="إيقاظ">إيقاظ (منفردة)</option>
                  <option value="إنجليزية">إنجليزية</option>
                  <option value="إعلامية">إعلامية</option>
                  <option value="ت.بدنية">ت.بدنية</option>
                  <option value="ت.إسلامية +تشكيلية+موسيقية">ت.إسلامية + تشكيلية + موسيقية</option>
                  <option value="تاريخ + جغرافيا+مدنية">تاريخ + جغرافيا + مدنية</option>
                </select>
                <p className="text-[10px] text-[#57534E] mt-1">
                  * عند اختيار «العلوم»، تتكفل المنصة الأم بتسجيل مادتي الرياضيات والإيقاظ معاً ومزامنة الحصص فورياً.
                </p>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#E7E5E4]">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-[#E7E5E4] hover:bg-[#F5F5F4] text-[#57534E]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-sm flex items-center gap-2"
                >
                  {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                  <span>تأكيد الإسناد الفوري</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          MODAL: تأكيد حذف حصة
          ═══════════════════════════════════════════════════════════════════ */}
      {slotToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in print:hidden">
          <div className="w-full max-w-sm bg-white rounded-3xl border border-red-200 p-6 shadow-xl animate-scale-in">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-[#1C1917]">تأكيد حذف الحصة</h3>
            </div>
            <p className="text-sm text-[#57534E] mb-4">
              هل أنت متأكد من حذف الحصة: <strong className="text-[#1C1917]">{slotToDelete.desc}</strong>؟
              <br />
              سيتم حذف الحصة نهائياً من جدول القسم.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setSlotToDelete(null)}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-[#E7E5E4] hover:bg-[#F5F5F4] text-[#57534E]"
              >
                تراجع
              </button>
              <button
                onClick={confirmDeleteSlot}
                disabled={isSaving}
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm"
              >
                {isSaving ? 'جاري الحذف...' : 'نعم، احذف'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════
          CSS SPECIFIC FOR CLEAN SINGLE-PAGE A4 PRINTING
          ═══════════════════════════════════════════════════════════════════ */}
      <style>{`
        @media print {
          @page {
            size: ${activeTab === 'today' ? 'A4 portrait' : 'A4 landscape'};
            margin: ${activeTab === 'today' ? '3mm 4mm' : '6mm'};
          }
          body {
            background: white !important;
            color: black !important;
            font-size: ${activeTab === 'today' ? '6.5pt' : '8.5pt'} !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header, nav, aside, footer, button, .print\\:hidden, [aria-label="تنقل الإدارة"] {
            display: none !important;
          }
          .break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          table {
            border-collapse: collapse !important;
          }
          td {
            padding: 1px 4px !important;
            line-height: 1.15 !important;
          }
          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .page-break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
            border: 1.5px solid #000 !important;
            margin-bottom: 8px !important;
            box-shadow: none !important;
            border-radius: 6px !important;
            background: white !important;
          }
        }
      `}</style>
    </div>
  );
}
