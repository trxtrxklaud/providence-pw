import { useCallback, useEffect, useRef, useState } from 'react';
import { useVisibilityPolling } from '@/lib/networkState';
import {
  MessageSquare,
  RefreshCw,
  Reply,
  CheckCircle2,
  XCircle,
  User,
  BookOpen,
  Clock,
  AlertCircle,
  Send,
  X,
  Trash2,
} from 'lucide-react';
import { adminService, type AdminMessage } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';

// ── helpers ────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  const days = Math.floor(hrs / 24);
  return `منذ ${days} يوم`;
}

// ── Reply Modal ─────────────────────────────────────────────────────────────

interface ReplyModalProps {
  message: AdminMessage;
  onClose: () => void;
  onSent: (id: number) => void;
}

function ReplyModal({ message, onClose, onSent }: ReplyModalProps) {
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const idempotencyKeyRef = useRef<string>(
    `adm-reply-${message.id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  );

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  async function handleSend() {
    if (!body.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      await adminService.replyToMessage(message.id, {
        body: body.trim(),
        idempotency_key: idempotencyKeyRef.current,
      });
      onSent(message.id);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number; data?: { message?: string } } };
      setError(
        e?.response?.status === 403
          ? 'هذه الرسالة خارج نطاق صندوقك — لا يمكن الرد عليها.'
          : e?.response?.data?.message || 'تعذّر إرسال الرد. تحقق من الاتصال وأعد المحاولة.',
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 space-y-4" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900">رد على رسالة</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              إلى: {message.sender?.name ?? 'وليّ أمر'}
              {message.student && ` · بشأن: ${message.student.name}`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Original message preview */}
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-relaxed max-h-24 overflow-y-auto">
          <span className="font-semibold text-slate-700 block mb-1">
            {message.subject ?? 'رسالة'}
          </span>
          {message.body}
        </div>

        {/* Reply body */}
        <textarea
          ref={textareaRef}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="اكتب ردك هنا…"
          rows={4}
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm text-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 leading-relaxed"
        />

        {error && (
          <p className="text-xs text-red-600 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={sending}
            className="flex-1 py-2.5 rounded-2xl border border-slate-200 text-sm text-slate-600 font-semibold hover:bg-slate-50 transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={handleSend}
            disabled={sending || !body.trim()}
            className="flex-1 py-2.5 rounded-2xl bg-indigo-600 text-white text-sm font-black flex items-center justify-center gap-2 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {sending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {sending ? 'جاري الإرسال…' : 'إرسال الرد'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Message Card ────────────────────────────────────────────────────────────

interface MessageCardProps {
  msg: AdminMessage;
  readOnly?: boolean;
  onReply: (msg: AdminMessage) => void;
  onMarkRead: (id: number) => void;
  onDelete: (id: number) => void;
}

function MessageCard({ msg, readOnly, onReply, onMarkRead, onDelete }: MessageCardProps) {
  const isUnread = msg.is_unread ?? !msg.read_at;

  return (
    <div
      className={`p-4 rounded-2xl border transition-colors ${
        isUnread
          ? 'bg-indigo-50/60 border-indigo-200/70'
          : 'bg-white border-slate-200/80'
      }`}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-slate-900 truncate">
                {msg.sender?.name ?? 'وليّ أمر غير معروف'}
              </span>
              {isUnread && (
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full shrink-0">
                  جديدة
                </span>
              )}
            </div>
            {msg.sender?.phone && (
              <p className="text-xs text-slate-400">{msg.sender.phone}</p>
            )}
          </div>
        </div>
        <span className="text-[11px] text-slate-400 shrink-0 flex items-center gap-1 mt-0.5">
          <Clock className="w-3 h-3" />
          {relativeTime(msg.created_at)}
        </span>
      </div>

      {/* Student badge */}
      {msg.student && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <BookOpen className="w-3.5 h-3.5 text-slate-400" />
          <span>
            بشأن التلميذ:{' '}
            <span className="font-semibold">{msg.student.name}</span>
            {msg.student.student_code && (
              <span className="text-slate-400 mr-1">({msg.student.student_code})</span>
            )}
          </span>
        </div>
      )}

      {/* Subject & body */}
      {msg.subject && (
        <p className="mt-2 text-xs font-semibold text-slate-700">{msg.subject}</p>
      )}
      <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
        {msg.body}
      </p>

      {/* Attachment */}
      {msg.attachment_url && (
        <a
          href={msg.attachment_url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline"
        >
          📎 عرض المرفق
        </a>
      )}

      {/* ردود الإدارة المسجلة مع توضيح العضو الذي رد */}
      {msg.replies && msg.replies.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
          <span className="text-[11px] font-black text-slate-500 block">
            ردود الإدارة ({msg.replies.length}):
          </span>
          {msg.replies.map((rep) => (
            <div
              key={rep.id}
              className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-indigo-700">
                  تم الرد بواسطة: {rep.actor_name || 'المدير الرئيسي'}
                </span>
                <span className="text-[10px] text-slate-400">{relativeTime(rep.created_at)}</span>
              </div>
              <p className="text-slate-700 whitespace-pre-wrap">{rep.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      {readOnly ? (
        <div className="mt-3">
          <span className="text-[11px] font-bold text-slate-400">
            وضع اطلاع فقط (قراءة دون إرسال أو تعديل)
          </span>
        </div>
      ) : (
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onReply(msg)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
          >
            <Reply className="w-3.5 h-3.5" />
            رد
          </button>
          {isUnread && (
            <button
              onClick={() => onMarkRead(msg.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-600 font-semibold hover:bg-slate-50 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
              تعليم كمقروءة
            </button>
          )}
        </div>
        <button
          onClick={() => onDelete(msg.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors mr-auto"
          title="حذف من صندوق الإدارة"
        >
          <Trash2 className="w-3.5 h-3.5" />
          حذف من الصندوق
        </button>
      </div>
      )}
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────

type FilterType = 'all' | 'unread';

export default function AdminMessagesPage() {
  const { isViewOnly } = useAuthStore();
  const readOnly = isViewOnly();
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [replySentId, setReplySentId] = useState<number | null>(null);
  const [replyTarget, setReplyTarget] = useState<AdminMessage | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMessages = useCallback(async () => {
    try {
      const data = await adminService.getAdminMessages();
      setMessages(data);
      setError(null);
      setForbidden(false);
    } catch (err: unknown) {
      const e = err as { response?: { status?: number } };
      // الخادم يقفل الصندوق على دور admin؛ عند سحب الصلاحية تُمسح الرسائل فوراً من الذاكرة والواجهة.
      if (e?.response?.status === 403) {
        setMessages([]);
        setForbidden(true);
        setError(null);
      } else {
        setError(
          e?.response?.status === 401
            ? 'انتهت الجلسة — سجّل الدخول من جديد'
            : 'تعذّر تحميل الرسائل. تحقق من الاتصال وأعد المحاولة.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useVisibilityPolling(
    () => {
      void fetchMessages();
    },
    20_000,
    !forbidden
  );

  async function handleMarkRead(id: number) {
    try {
      const res = await adminService.markMessageRead(id);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read_at: res.read_at } : m)));
    } catch {
      setError('تعذّر تعليم الرسالة كمقروءة.');
    }
  }

  function handleReplySent(id: number) {
    setReplySentId(id);
    setReplyTarget(null);
    // بعد الرد تُعاد القراءة من الخادم: حالة القراءة يحددها لا التخمين المحلي.
    void fetchMessages();
    setTimeout(() => setReplySentId(null), 4000);
  }

  async function confirmDelete() {
    if (!deleteConfirmId) return;
    setDeleting(true);
    try {
      await adminService.deleteMessage(deleteConfirmId);
      setMessages((prev) => prev.filter((m) => m.id !== deleteConfirmId));
      setDeleteConfirmId(null);
    } catch {
      setError('تعذّر حذف الرسالة من صندوق الإدارة.');
    } finally {
      setDeleting(false);
    }
  }

  const isUnread = (m: AdminMessage) => m.is_unread ?? !m.read_at;
  const unreadCount = messages.filter(isUnread).length;
  const displayed = filter === 'unread' ? messages.filter(isUnread) : messages;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Reply modal */}
      {replyTarget && (
        <ReplyModal
          message={replyTarget}
          onClose={() => setReplyTarget(null)}
          onSent={handleReplySent}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">حذف الرسالة من صندوق الإدارة</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                تنبيه: هذا الإجراء سيخفي الرسالة من صندوق وارد الإدارة لجميع موظفي الإدارة، ولن تُحذف لدى الطرف الآخر أو من السجلات.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={deleting}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? 'جاري الحذف…' : 'تأكيد الحذف'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reply success toast */}
      {replySentId !== null && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-5 py-3 rounded-2xl bg-green-600 text-white text-sm font-semibold shadow-xl">
          <CheckCircle2 className="w-4 h-4" />
          تم إرسال الرد بنجاح
        </div>
      )}

      {/* Header */}
      <div className="rounded-3xl bg-[#0e0e16] border border-white/10 text-white p-5 shadow-xl shadow-slate-950/25 flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span>صندوق المراسلات الإدارية</span>
            {unreadCount > 0 && (
              <span className="text-xs font-black text-amber-950 bg-amber-400 rounded-full px-2 py-0.5">
                {unreadCount} جديدة
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-300 font-medium mt-0.5">
            رسائل أولياء الأمور الواردة إلى إدارة المدرسة
          </p>
        </div>

        <button
          onClick={() => { setLoading(true); fetchMessages(); }}
          disabled={loading}
          className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors disabled:opacity-50 cursor-pointer"
          title="تحديث الرسائل"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* الصندوق محصور بدور الإدارة */}
      {forbidden ? (
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs max-w-xl mx-auto space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <p className="text-sm font-black text-slate-900">صندوق المراسلات غير متاح لهذا الحساب</p>
          <p className="text-xs text-slate-500 leading-relaxed">
            يفتح الخادم هذا الصندوق لحسابات الإدارة (دور admin) فقط.
          </p>
          <button
            onClick={() => { setLoading(true); fetchMessages(); }}
            disabled={loading}
            className="mt-1 text-xs text-indigo-600 underline"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <>
          {/* Filter tabs */}
          <div className="flex gap-2">
            {(['all', 'unread'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  filter === f
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f === 'all' ? `الكل (${messages.length})` : `غير مقروءة (${unreadCount})`}
              </button>
            ))}
          </div>

          {/* Loading */}
          {loading && messages.length === 0 && (
            <div className="flex justify-center py-16">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
            </div>
          )}
        </>
      )}

      {/* Error */}
      {!forbidden && error && !loading && (
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-800">تعذّر التحميل</p>
            <p className="text-xs text-red-600 mt-0.5">{error}</p>
            <button
              onClick={() => { setLoading(true); fetchMessages(); }}
              className="mt-2 text-xs text-red-700 underline"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!forbidden && !loading && !error && displayed.length === 0 && (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-bold text-slate-500">
            {filter === 'unread' ? 'لا توجد رسائل غير مقروءة' : 'لا توجد رسائل واردة بعد'}
          </p>
        </div>
      )}

      {/* Message list */}
      {!forbidden && !error && displayed.length > 0 && (
        <div className="space-y-3">
          {displayed.map((msg) => (
            <MessageCard
              key={msg.id}
              msg={msg}
              readOnly={readOnly}
              onReply={setReplyTarget}
              onMarkRead={handleMarkRead}
              onDelete={setDeleteConfirmId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
