import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { useVisibilityPolling } from '@/lib/networkState';
import {
  teacherAPI,
  type TeacherMessageItem,
  type TeacherSection,
  type SectionStudent,
  type RecipientPreviewResponse,
} from '../../services/teacherApi';
import {
  MessageSquare,
  Send,
  Reply,
  CheckCheck,
  Plus,
  RefreshCw,
  GraduationCap,
  Clock,
  X,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  ChevronDown,
  Trash2,
  Undo2,
  UserCheck,
  ShieldAlert,
  Paperclip,
  Building2,
  User,
} from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';

function relativeTime(iso: string): string {
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) return 'الآن';
    if (mins < 60) return `منذ ${mins} دقيقة`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `منذ ${hrs} ساعة`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return 'أمس';
    if (days < 30) return `منذ ${days} يوم`;
    return new Date(iso).toLocaleDateString('ar-TN');
  } catch {
    return iso;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Discard Confirmation Modal
// ─────────────────────────────────────────────────────────────────────────────

interface DiscardConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const DiscardConfirmModal: React.FC<DiscardConfirmModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-60 flex items-center justify-center p-4 animate-in fade-in duration-200"
      dir="rtl"
    >
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4 animate-in zoom-in-95 duration-200">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-base font-extrabold text-slate-900">
            إلغاء كتابة الرسالة؟
          </h4>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            هل أنت متأكد من رغبتك في الإلغاء؟ سيتم فقدان النص والمحتوى غير المرسل نهائياً.
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            متابعة الكتابة
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm shadow-rose-600/25 transition-all cursor-pointer"
          >
            نعم، إلغاء ومسح
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Action Confirmation Modal (for Recall & Delete)
// ─────────────────────────────────────────────────────────────────────────────

interface ActionConfirmModalProps {
  isOpen: boolean;
  type: 'recall' | 'delete';
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

const ActionConfirmModal: React.FC<ActionConfirmModalProps> = ({
  isOpen,
  type,
  onConfirm,
  onCancel,
  loading,
}) => {
  if (!isOpen) return null;

  const isRecall = type === 'recall';

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-60 flex items-center justify-center p-4 animate-in fade-in duration-200"
      dir="rtl"
    >
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center space-y-4 animate-in zoom-in-95 duration-200">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto border ${
            isRecall
              ? 'bg-amber-50 text-amber-600 border-amber-200/60'
              : 'bg-rose-50 text-rose-600 border-rose-200/60'
          }`}
        >
          {isRecall ? <Undo2 className="w-6 h-6" /> : <Trash2 className="w-6 h-6" />}
        </div>
        <div>
          <h4 className="text-base font-extrabold text-slate-900">
            {isRecall ? 'سحب الرسالة (إلغاء الإرسال)' : 'حذف الرسالة من صندوقك'}
          </h4>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {isRecall
              ? 'هل أنت متأكد من سحب هذه الرسالة؟ لن يتمكن المتلقي من قراءتها وسيظهر للطرفين أنه قد تم سحب الرسالة. لا يمكن سحبها إذا قرأها المتلقي بالفعل.'
              : 'هل أنت متأكد من حذف هذه الرسالة من صندوقك؟ ستختفي من واجهتك فقط، ولن تُحذف من صندوق الطرف الآخر أو من السجلات.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            تراجع
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5 ${
              isRecall
                ? 'bg-amber-500 hover:bg-amber-600 shadow-sm shadow-amber-500/25'
                : 'bg-rose-600 hover:bg-rose-700 shadow-sm shadow-rose-600/25'
            }`}
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>جارٍ التنفيذ...</span>
              </>
            ) : isRecall ? (
              'نعم، اسحب الرسالة'
            ) : (
              'نعم، احذف من صندوقي'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Reply Modal
// ─────────────────────────────────────────────────────────────────────────────

interface ReplyModalProps {
  message: TeacherMessageItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newId: number) => void;
  accentBg: string;
}

const ReplyModal: React.FC<ReplyModalProps> = ({
  message,
  isOpen,
  onClose,
  onSuccess,
  accentBg,
}) => {
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isOffline = useAppStore((s) => s.isOffline);
  const [isDiscardPromptOpen, setIsDiscardPromptOpen] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => 'reply_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));

  useEffect(() => {
    if (isOpen) {
      setBody('');
      setAttachment(null);
      setError(null);
      setIsDiscardPromptOpen(false);
      setIdempotencyKey('reply_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const recipientName = message.is_outgoing
    ? message.recipient?.name || 'المستلم'
    : message.sender?.name || (message.sender?.role === 'admin' ? 'إدارة المدرسة' : 'ولي الأمر');

  const handleAttemptClose = () => {
    if (body.trim().length > 0 || attachment !== null) {
      setIsDiscardPromptOpen(true);
    } else {
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    setIsDiscardPromptOpen(false);
    setBody('');
    setAttachment(null);
    onClose();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      setError('أنت غير متصل بالإنترنت. يتطلب إرسال الرد اتصالاً بالخادم.');
      return;
    }
    if (!body.trim()) {
      setError('يرجى كتابة نص الرد.');
      return;
    }

    try {
      setSending(true);
      setError(null);
      const res = await teacherAPI.replyMessage(message.id, {
        body: body.trim(),
        subject: message.subject ? `رد: ${message.subject}` : 'رد من المعلم',
        attachment: attachment || undefined,
        idempotency_key: idempotencyKey,
      });
      onSuccess(res.id);
      onClose();
    } catch (err: any) {
      // Keep body & attachment intact so user does not lose input
      setError(err?.response?.data?.message || err?.message || 'تعذر إرسال الرد. يرجى المحاولة ثانية.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
        dir="rtl"
      >
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-xl text-white ${accentBg}`}>
                <Reply className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  الرد على الرسالة
                </h3>
                <p className="text-xs text-slate-500">
                  إلى: <span className="font-bold text-slate-700">{recipientName}</span>
                  {message.student && ` — بخصوص التلميذ: ${message.student.name}`}
                </p>
              </div>
            </div>
            <button
              onClick={handleAttemptClose}
              disabled={sending}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Original Message Quote */}
          <div className="mb-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-700 truncate">
              {message.subject || 'بدون موضوع'}
            </p>
            <p className="line-clamp-2 text-slate-500">{message.body}</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                نص الرد <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب ردك هنا..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 resize-none transition-all"
                autoFocus
                disabled={sending}
              />
            </div>

            {/* Optional Attachment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                مرفق اختياري (صورة أو ملف PDF)
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors">
                  <Paperclip className="w-4 h-4 text-slate-400" />
                  <span>{attachment ? attachment.name : 'اختر ملفاً مرفقاً'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAttachment(e.target.files[0]);
                      }
                    }}
                    disabled={sending}
                  />
                </label>
                {attachment && (
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    disabled={sending}
                    className="text-xs text-rose-600 hover:underline p-1 cursor-pointer"
                  >
                    إلغاء المرفق
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleAttemptClose}
                disabled={sending}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isOffline || sending || !body.trim()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-xs font-black text-white bg-amber-500 hover:bg-amber-600 shadow-sm shadow-amber-500/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جارٍ الإرسال...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>إرسال الرد</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <DiscardConfirmModal
        isOpen={isDiscardPromptOpen}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setIsDiscardPromptOpen(false)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// New Message Modal
// ─────────────────────────────────────────────────────────────────────────────

interface NewMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (msg?: string) => void;
  accentBg: string;
}

const NewMessageModal: React.FC<NewMessageModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  accentBg,
}) => {
  // Target choice: 'admin' vs 'parent'
  const isOffline = useAppStore((s) => s.isOffline);
  const [targetType, setTargetType] = useState<'admin' | 'parent'>('admin');

  // Hierarchy for parent selection
  const [sections, setSections] = useState<TeacherSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<number | ''>('');
  const [students, setStudents] = useState<SectionStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | ''>('');

  // Recipient preview state
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState<RecipientPreviewResponse | null>(null);
  const [selectedParentUserId, setSelectedParentUserId] = useState<number | null>(null);

  // Form content
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);

  // Status
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDiscardPromptOpen, setIsDiscardPromptOpen] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));

  // Initialize or reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setTargetType('admin');
      setSubject('');
      setBody('');
      setAttachment(null);
      setError(null);
      setSelectedSectionId('');
      setSelectedStudentId('');
      setStudents([]);
      setPreviewData(null);
      setSelectedParentUserId(null);
      setIsDiscardPromptOpen(false);
      setIdempotencyKey('msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9));

      // Load admin recipient preview immediately
      setPreviewLoading(true);
      teacherAPI
        .getRecipientPreview({ target_type: 'admin' })
        .then((data) => setPreviewData(data))
        .catch(() => {
          setPreviewData({
            can_send: true,
            target_type: 'admin',
            admin_name: 'إدارة مجمع لا بروفيدانس',
            parents: [],
          });
        })
        .finally(() => setPreviewLoading(false));

      // Preload teacher sections
      setLoadingSections(true);
      teacherAPI
        .getSections()
        .then((data) => {
          setSections(data);
          if (data.length === 1) {
            setSelectedSectionId(data[0].id);
          }
        })
        .catch(() => setError('تعذر تحميل قائمة الأقسام.'))
        .finally(() => setLoadingSections(false));
    }
  }, [isOpen]);

  // Load students when section changes
  useEffect(() => {
    if (targetType !== 'parent') return;

    if (!selectedSectionId) {
      setStudents([]);
      setSelectedStudentId('');
      setPreviewData(null);
      setSelectedParentUserId(null);
      return;
    }

    setLoadingStudents(true);
    setSelectedStudentId('');
    setPreviewData(null);
    setSelectedParentUserId(null);

    teacherAPI
      .getSectionStudents(Number(selectedSectionId))
      .then((data) => setStudents(data))
      .catch(() => setError('تعذر تحميل تلاميذ هذا القسم.'))
      .finally(() => setLoadingStudents(false));
  }, [selectedSectionId, targetType]);

  // Handle target type toggle
  const handleSwitchTarget = (type: 'admin' | 'parent') => {
    if (type === targetType) return;
    setTargetType(type);
    setError(null);

    if (type === 'admin') {
      setPreviewLoading(true);
      teacherAPI
        .getRecipientPreview({ target_type: 'admin' })
        .then((data) => setPreviewData(data))
        .catch(() => {
          setPreviewData({
            can_send: true,
            target_type: 'admin',
            admin_name: 'إدارة مجمع لا بروفيدانس',
            parents: [],
          });
        })
        .finally(() => setPreviewLoading(false));
    } else {
      // Switching to parent
      if (selectedStudentId) {
        loadStudentParentPreview(Number(selectedStudentId));
      } else {
        setPreviewData(null);
        setSelectedParentUserId(null);
      }
    }
  };

  // Load preview when student changes
  const loadStudentParentPreview = async (studentId: number) => {
    try {
      setPreviewLoading(true);
      setError(null);
      const res = await teacherAPI.getRecipientPreview({
        target_type: 'parent',
        student_id: studentId,
      });
      setPreviewData(res);
      if (res.parents && res.parents.length > 0) {
        setSelectedParentUserId(res.parents[0].user_id);
      } else {
        setSelectedParentUserId(null);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذر التحقق من حساب ولي الأمر.');
      setPreviewData({
        can_send: false,
        target_type: 'parent',
        parents: [],
        message: 'تعذر التحقق من ربط ولي الأمر لهذا التلميذ.',
      });
      setSelectedParentUserId(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSelectStudent = (studentIdStr: string) => {
    if (!studentIdStr) {
      setSelectedStudentId('');
      setPreviewData(null);
      setSelectedParentUserId(null);
      return;
    }

    const sId = Number(studentIdStr);
    setSelectedStudentId(sId);
    loadStudentParentPreview(sId);
  };

  const canSubmit = useMemo(() => {
    if (isOffline || sending) return false;
    if (!body.trim()) return false;
    if (targetType === 'admin') {
      return previewData?.can_send ?? true;
    }
    // Parent target
    if (!selectedStudentId) return false;
    if (!previewData?.can_send) return false;
    if (!previewData.parents || previewData.parents.length === 0) return false;
    return true;
  }, [isOffline, sending, body, targetType, selectedStudentId, previewData]);

  const handleAttemptClose = () => {
    if (body.trim().length > 0 || subject.trim().length > 0 || attachment !== null) {
      setIsDiscardPromptOpen(true);
    } else {
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    setIsDiscardPromptOpen(false);
    setSubject('');
    setBody('');
    setAttachment(null);
    onClose();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    try {
      setSending(true);
      setError(null);

      await teacherAPI.sendMessage({
        target_type: targetType,
        student_id: targetType === 'parent' ? Number(selectedStudentId) : undefined,
        parent_user_id: targetType === 'parent' && selectedParentUserId ? selectedParentUserId : undefined,
        subject: subject.trim() || undefined,
        body: body.trim(),
        attachment: attachment || undefined,
        idempotency_key: idempotencyKey,
      });

      onSuccess(
        targetType === 'admin'
          ? 'تم إرسال الرسالة إلى إدارة المدرسة بنجاح.'
          : 'تم إرسال الرسالة إلى ولي الأمر بنجاح.'
      );
      onClose();
    } catch (err: any) {
      // Keep form intact so user does not lose typed data
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'تعذر إرسال الرسالة. يرجى مراجعة البيانات والمحاولة مرة أخرى.'
      );
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto"
        dir="rtl"
      >
        <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 my-6">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-xl text-white ${accentBg}`}>
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  رسالة جديدة
                </h3>
                <p className="text-xs text-slate-500">
                  اختر وجهة الرسالة واكتب النص المطلوب
                </p>
              </div>
            </div>
            <button
              onClick={handleAttemptClose}
              disabled={sending}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Target Selector Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-4">
            <button
              type="button"
              onClick={() => handleSwitchTarget('admin')}
              disabled={sending}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                targetType === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-amber-500" />
              <span>إلى إدارة المدرسة</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTarget('parent')}
              disabled={sending}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                targetType === 'parent'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-sky-500" />
              <span>إلى ولي أمر تلميذ</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSend} className="space-y-4">
            {/* If Admin Target: Display Admin Recipient Preview */}
            {targetType === 'admin' && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-600" />
                    <span className="text-xs font-extrabold text-slate-800">
                      المستلم: {previewData?.admin_name || 'إدارة مجمع لا بروفيدانس'}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                    الإدارة العامة
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  تصل هذه الرسالة مباشرة إلى صندوق إدارة المؤسسة للمتابعة والرد.
                </p>
              </div>
            )}

            {/* If Parent Target: Section and Student Pickers */}
            {targetType === 'parent' && (
              <>
                {/* Section Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    القسم <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedSectionId}
                      onChange={(e) =>
                        setSelectedSectionId(e.target.value ? Number(e.target.value) : '')
                      }
                      disabled={loadingSections || sending}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all appearance-none cursor-pointer"
                    >
                      <option value="">
                        {loadingSections ? 'جارٍ تحميل الأقسام...' : '— اختر القسم —'}
                      </option>
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.name} {sec.level ? `(${sec.level})` : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                {/* Student Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    التلميذ <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedStudentId}
                      onChange={(e) => handleSelectStudent(e.target.value)}
                      disabled={!selectedSectionId || loadingStudents || sending}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all appearance-none cursor-pointer disabled:bg-slate-50 disabled:text-slate-400"
                    >
                      <option value="">
                        {!selectedSectionId
                          ? '— اختر القسم أولاً —'
                          : loadingStudents
                          ? 'جارٍ تحميل التلاميذ...'
                          : '— اختر التلميذ —'}
                      </option>
                      {students.map((st) => (
                        <option key={st.student_id} value={st.student_id}>
                          {st.name} {st.student_code ? `(${st.student_code})` : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                {/* Recipient Preview / Unlinked Alert */}
                {selectedStudentId && (
                  <div className="pt-1">
                    {previewLoading ? (
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
                        <span>جارٍ التحقق من حساب ولي الأمر المرتبط...</span>
                      </div>
                    ) : previewData?.can_send ? (
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-extrabold">
                            <UserCheck className="w-4 h-4 text-emerald-600" />
                            <span>المتلقي المعتمد للرسالة:</span>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-200/80 text-emerald-800">
                            حساب مفعّل
                          </span>
                        </div>

                        {/* If single parent */}
                        {previewData.parents.length === 1 && (
                          <div className="bg-white/80 p-2.5 rounded-xl border border-emerald-100 flex items-center justify-between">
                            <div>
                              <p className="font-bold text-slate-800 text-xs">
                                {previewData.parents[0].name}
                                {previewData.parents[0].relationship && (
                                  <span className="text-slate-500 font-normal mr-1">
                                    ({previewData.parents[0].relationship})
                                  </span>
                                )}
                              </p>
                              {previewData.parents[0].phone && (
                                <p className="text-[11px] text-slate-500 font-mono mt-0.5" dir="ltr">
                                  {previewData.parents[0].phone}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* If multiple parents linked */}
                        {previewData.parents.length > 1 && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-emerald-800">
                              اختر ولي الأمر المستهدف:
                            </p>
                            <div className="space-y-1">
                              {previewData.parents.map((parent) => (
                                <label
                                  key={parent.user_id}
                                  className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-colors ${
                                    selectedParentUserId === parent.user_id
                                      ? 'bg-white border-emerald-500 shadow-xs'
                                      : 'bg-emerald-50/50 border-emerald-200 hover:bg-white'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="radio"
                                      name="selected_parent"
                                      value={parent.user_id}
                                      checked={selectedParentUserId === parent.user_id}
                                      onChange={() => setSelectedParentUserId(parent.user_id)}
                                      className="accent-emerald-600"
                                    />
                                    <span className="font-bold text-slate-800 text-xs">
                                      {parent.name}
                                      {parent.relationship && (
                                        <span className="text-slate-500 font-normal mr-1">
                                          ({parent.relationship})
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                  {parent.phone && (
                                    <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                                      {parent.phone}
                                    </span>
                                  )}
                                </label>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Refusal Banner when no parent is linked */
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1.5">
                        <div className="flex items-center gap-2 font-extrabold text-rose-700">
                          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
                          <span>تعذّر إرسال الرسالة إلى الولي</span>
                        </div>
                        <p className="text-slate-600 leading-relaxed text-[11px]">
                          {previewData?.message ||
                            'لا يوجد حساب ولي أمر مفعّل ومرتبط بهذا التلميذ حالياً. يرجى مراجعة إدارة المدرسة لربط الحساب.'}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          * تنبيه: لن يتم تحويل الرسالة إلى الإدارة تلقائياً لضمان دقة المراسلات وخصوصيتها.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Subject */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                موضوع الرسالة <span className="text-slate-400 font-normal">(اختياري)</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: متابعة دراسية / استفسار / تنبيه"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                disabled={sending}
              />
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                نص الرسالة <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب نص الرسالة هنا..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 resize-none transition-all"
                disabled={sending}
              />
            </div>

            {/* Optional Attachment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                مرفق اختياري (صورة أو ملف PDF)
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors">
                  <Paperclip className="w-4 h-4 text-slate-400" />
                  <span>{attachment ? attachment.name : 'اختر ملفاً مرفقاً'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setAttachment(e.target.files[0]);
                      }
                    }}
                    disabled={sending}
                  />
                </label>
                {attachment && (
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    disabled={sending}
                    className="text-xs text-rose-600 hover:underline p-1 cursor-pointer"
                  >
                    إلغاء المرفق
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleAttemptClose}
                disabled={sending}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-xs font-black text-white bg-amber-500 hover:bg-amber-600 shadow-sm shadow-amber-500/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>جارٍ الإرسال...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>إرسال الرسالة</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <DiscardConfirmModal
        isOpen={isDiscardPromptOpen}
        onConfirm={handleConfirmDiscard}
        onCancel={() => setIsDiscardPromptOpen(false)}
      />
    </>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main TeacherMessagesPage Component
// ─────────────────────────────────────────────────────────────────────────────

type FilterTab = 'all' | 'unread' | 'incoming' | 'outgoing';

export default function TeacherMessagesPage() {
  const { user } = useAuthStore();
  const isOffline = useAppStore((s) => s.isOffline);
  const isFemale = user?.gender === 'female' || (user as any)?.role === 'teacher_female';

  const accentBg = isFemale
    ? 'bg-[#4f8a14] hover:bg-[#3f7010]'
    : 'bg-[#1f7fb5] hover:bg-[#186692]';

  const [messages, setMessages] = useState<TeacherMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('all');

  // Modals state
  const [replyMessage, setReplyMessage] = useState<TeacherMessageItem | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [actionConfirm, setActionConfirm] = useState<{
    type: 'recall' | 'delete';
    message: TeacherMessageItem;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Notifications
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const fetchMessages = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError(null);
      const res = await teacherAPI.getMessages();
      setMessages(res.messages || []);
    } catch (err: any) {
      if (!silent) {
        setError(err?.response?.data?.message || err?.message || 'تعذر تحميل الرسائل.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const handleManualRefresh = useCallback(() => {
    void fetchMessages(false);
  }, [fetchMessages]);

  useEffect(() => {
    fetchMessages(false);
  }, [fetchMessages]);

  useVisibilityPolling(() => {
    fetchMessages(true);
  }, 30_000);

  const handleMarkRead = async (messageId: number) => {
    try {
      await teacherAPI.markMessageRead(messageId);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, is_unread: false, read_at: new Date().toISOString() }
            : m
        )
      );
    } catch (err: any) {
      setErrorNotice(err?.response?.data?.message || 'تعذر تعليم الرسالة كمقروءة.');
    }
  };

  const handleExecuteActionConfirm = async () => {
    if (!actionConfirm) return;
    const { type, message } = actionConfirm;

    try {
      setActionLoading(true);
      setErrorNotice(null);

      if (type === 'recall') {
        const res = await teacherAPI.recallMessage(message.id);
        // Update local message to recalled state
        setMessages((prev) =>
          prev.map((m) =>
            m.id === message.id
              ? {
                  ...m,
                  is_recalled: true,
                  recalled_at: new Date().toISOString(),
                  body: 'تم سحب هذه الرسالة',
                  can_recall: false,
                  attachment_url: null,
                }
              : m
          )
        );
        setSuccessNotice(res.message || 'تم سحب الرسالة بنجاح.');
      } else {
        // Delete from my box only
        const res = await teacherAPI.deleteMessage(message.id);
        setMessages((prev) => prev.filter((m) => m.id !== message.id));
        setSuccessNotice(res.message || 'تم حذف الرسالة من صندوقك بنجاح.');
      }
      setActionConfirm(null);
    } catch (err: any) {
      setErrorNotice(err?.response?.data?.message || err?.message || 'تعذر تنفيذ الإجراء.');
      // Refresh list to keep sync if state changed
      fetchMessages();
      setActionConfirm(null);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredMessages = useMemo(() => {
    switch (filter) {
      case 'unread':
        return messages.filter((m) => m.is_unread);
      case 'incoming':
        return messages.filter((m) => !m.is_outgoing);
      case 'outgoing':
        return messages.filter((m) => m.is_outgoing);
      case 'all':
      default:
        return messages;
    }
  }, [messages, filter]);

  const unreadCount = useMemo(() => {
    return messages.filter((m) => m.is_unread).length;
  }, [messages]);

  return (
    <div className="space-y-5 max-w-4xl mx-auto" dir="rtl">
      {/* Page Header (Charcoal Header Banner matching Admin) */}
      <div className="rounded-3xl bg-[#0e0e16] border border-white/10 text-white p-5 shadow-xl shadow-slate-950/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span>الرسائل والتنبيهات المباشرة</span>
            <MessageSquare className="w-5 h-5 text-amber-400" />
            {unreadCount > 0 && (
              <span className="text-xs font-black text-amber-950 bg-amber-400 rounded-full px-2 py-0.5">
                {unreadCount} جديدة
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            قناة التواصل المباشر مع إدارة المدرسة وأولياء أمور تلاميذك
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleManualRefresh}
            disabled={loading}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors disabled:opacity-50 cursor-pointer"
            title="تحديث الرسائل"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsNewModalOpen(true)}
            disabled={isOffline}
            title={isOffline ? 'يتطلب إنشاء رسالة جديدة اتصالاً بالإنترنت' : undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black text-white bg-amber-500 hover:bg-amber-600 shadow-md shadow-amber-500/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            <span>رسالة جديدة</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between animate-in fade-in">
          <span>{successNotice}</span>
          <button
            onClick={() => setSuccessNotice(null)}
            className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorNotice && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center justify-between animate-in fade-in">
          <span>{errorNotice}</span>
          <button
            onClick={() => setErrorNotice(null)}
            className="text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setFilter('all')}
          className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-[#0e0e16] text-amber-400 border border-amber-500/30 shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          جميع الرسائل ({messages.length})
        </button>

        <button
          onClick={() => setFilter('unread')}
          className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            filter === 'unread'
              ? 'bg-[#0e0e16] text-amber-400 border border-amber-500/30 shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <span>غير المقروءة</span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-amber-500 text-amber-950">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setFilter('incoming')}
          className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            filter === 'incoming'
              ? 'bg-[#0e0e16] text-amber-400 border border-amber-500/30 shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          الواردة ({messages.filter((m) => !m.is_outgoing).length})
        </button>

        <button
          onClick={() => setFilter('outgoing')}
          className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
            filter === 'outgoing'
              ? 'bg-[#0e0e16] text-amber-400 border border-amber-500/30 shadow-md'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          الصادرة ({messages.filter((m) => m.is_outgoing).length})
        </button>
      </div>

      {/* Error State */}
      {error && (
        <ErrorState
          title="تعذر تحميل الرسائل"
          message={error}
          onRetry={handleManualRefresh}
        />
      )}

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-4 bg-white rounded-3xl border border-slate-100 animate-pulse space-y-3"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 bg-slate-200 rounded-md w-32" />
                <div className="h-3 bg-slate-100 rounded-md w-16" />
              </div>
              <div className="h-3 bg-slate-100 rounded-md w-3/4" />
              <div className="h-3 bg-slate-100 rounded-md w-1/2" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredMessages.length === 0 && (
        <EmptyState
          icon={<MessageSquare className="w-8 h-8 text-slate-300" />}
          title={
            filter === 'unread'
              ? 'لا توجد رسائل غير مقروءة'
              : filter === 'incoming'
              ? 'لا توجد رسائل واردة بعد'
              : filter === 'outgoing'
              ? 'لا توجد رسائل صادرة بعد'
              : 'صندوق الرسائل فارغ'
          }
          description="يمكنك بدء التواصل مع إدارة المدرسة أو أولياء أمور تلاميذك بالضغط على «رسالة جديدة» أعلاه."
        />
      )}

      {/* Messages List */}
      {!loading && !error && filteredMessages.length > 0 && (
        <div className="space-y-3">
          {filteredMessages.map((msg) => {
            const isUnread = msg.is_unread;
            const isOutgoing = msg.is_outgoing;
            const isRecalled = !!msg.is_recalled;

            const partyName = isOutgoing
              ? msg.recipient?.name || (msg.recipient?.role === 'admin' ? 'إدارة المدرسة' : 'ولي الأمر')
              : msg.sender?.name || (msg.sender?.role === 'admin' ? 'إدارة المدرسة' : 'ولي الأمر');

            const initial = partyName.trim().charAt(0) || (isOutgoing ? 'م' : 'و');

            return (
              <div
                key={msg.id}
                className={`relative overflow-hidden rounded-3xl transition-all duration-200 p-4 sm:p-5 flex flex-col justify-between ${
                  isRecalled
                    ? 'border border-slate-200 bg-slate-50/60 dark:bg-slate-900/40 opacity-80'
                    : isUnread
                    ? 'border-2 border-amber-400 dark:border-amber-500/60 bg-amber-50/20 dark:bg-amber-950/10 shadow-md shadow-amber-500/10'
                    : 'border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 shadow-xs hover:shadow-md'
                }`}
              >
                <div>
                  {/* Sender / Recipient Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full font-black text-sm flex items-center justify-center shrink-0 shadow-xs text-white ${
                          isRecalled
                            ? 'bg-slate-400'
                            : isOutgoing
                            ? 'bg-gradient-to-tr from-sky-400 via-indigo-500 to-purple-600'
                            : 'bg-gradient-to-tr from-amber-400 to-orange-500'
                        }`}
                      >
                        {initial}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                            {isOutgoing ? `إلى: ${partyName}` : `من: ${partyName}`}
                          </span>

                          {isRecalled && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200 shrink-0 select-none">
                              <Undo2 className="w-3 h-3 text-slate-500" />
                              <span>تم سحبها</span>
                            </span>
                          )}

                          {!isRecalled && isUnread && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-amber-950 border border-amber-500/40 shadow-xs shrink-0 select-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-900 animate-pulse" />
                              <span>جديدة</span>
                            </span>
                          )}

                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              isOutgoing
                                ? 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                : msg.sender?.role === 'admin'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                            }`}
                          >
                            {isOutgoing
                              ? 'صادرة مني'
                              : msg.sender?.role === 'admin'
                              ? 'إدارة المدرسة'
                              : 'ولي أمر'}
                          </span>
                        </div>

                        {msg.student && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              بشأن التلميذ:{' '}
                              <strong className="font-bold text-slate-700 dark:text-slate-200">
                                {msg.student.name}
                              </strong>
                              {msg.section && (
                                <span className="text-slate-400 mr-1 font-normal">
                                  ({msg.section.name})
                                </span>
                              )}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="text-[11px] text-slate-400 shrink-0 whitespace-nowrap mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{relativeTime(msg.created_at)}</span>
                    </span>
                  </div>

                  {/* Subject & Body */}
                  {msg.subject && (
                    <h4
                      className={`mt-2.5 text-xs sm:text-sm font-black ${
                        isRecalled
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {msg.subject}
                    </h4>
                  )}

                  <div className="mt-1">
                    {isRecalled ? (
                      <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-slate-500 text-xs italic flex items-center gap-2">
                        <Undo2 className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>تم سحب هذه الرسالة من قِبل المرسل.</span>
                      </div>
                    ) : (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                        {msg.body}
                      </p>
                    )}
                  </div>

                  {/* Attachment if present and not recalled */}
                  {!isRecalled && msg.attachment_url && (
                    <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                      <a
                        href={msg.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>عرض المرفق ({msg.attachment_name || 'ملف مرفق'})</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Actions & Status Bar */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs flex-wrap gap-2">
                  <div className="text-[11px] text-slate-400 flex items-center gap-2">
                    {msg.read_at ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>تمت القراءة</span>
                      </span>
                    ) : isOutgoing ? (
                      <span className="text-slate-400">لم تُقرأ بعد</span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Mark as read for unread incoming non-recalled */}
                    {!isRecalled && isUnread && !isOutgoing && (
                      <button
                        onClick={() => handleMarkRead(msg.id)}
                        className="px-3 py-1.5 rounded-xl text-teal-700 dark:text-teal-400 text-xs font-bold hover:underline transition-colors cursor-pointer"
                      >
                        تعليم كمقروء
                      </button>
                    )}

                    {/* Reply for incoming non-recalled */}
                    {!isRecalled && !isOutgoing && (
                      <button
                        onClick={() => setReplyMessage(msg)}
                        className="px-5 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-extrabold shadow-sm shadow-amber-500/25 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Reply className="w-3.5 h-3.5" />
                        <span>رد</span>
                      </button>
                    )}

                    {/* Recall for unread outgoing non-recalled */}
                    {!isRecalled && isOutgoing && msg.can_recall && (
                      <button
                        onClick={() => setActionConfirm({ type: 'recall', message: msg })}
                        className="px-3.5 py-1.5 rounded-xl text-amber-700 hover:bg-amber-50 border border-amber-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="سحب الرسالة قبل أن يقرأها الطرف الآخر"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>سحب الرسالة</span>
                      </button>
                    )}

                    {/* Delete from my box only */}
                    <button
                      onClick={() => setActionConfirm({ type: 'delete', message: msg })}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="حذف من صندوقي"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reply Modal */}
      {replyMessage && (
        <ReplyModal
          message={replyMessage}
          isOpen={!!replyMessage}
          onClose={() => setReplyMessage(null)}
          onSuccess={() => {
            setSuccessNotice('تم إرسال الرد بنجاح.');
            fetchMessages();
          }}
          accentBg={accentBg}
        />
      )}

      {/* New Message Modal */}
      <NewMessageModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={(msg) => {
          setSuccessNotice(msg || 'تم إرسال الرسالة بنجاح.');
          fetchMessages();
        }}
        accentBg={accentBg}
      />

      {/* Action Confirmation Modal (Recall / Delete) */}
      <ActionConfirmModal
        isOpen={!!actionConfirm}
        type={actionConfirm?.type || 'delete'}
        loading={actionLoading}
        onConfirm={handleExecuteActionConfirm}
        onCancel={() => {
          if (!actionLoading) setActionConfirm(null);
        }}
      />
    </div>
  );
}
