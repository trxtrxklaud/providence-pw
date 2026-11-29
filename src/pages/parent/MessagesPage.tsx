import React, { useEffect, useState, useRef, useCallback } from 'react';
import { parentAPI, type MessageItem } from '../../services/parentApi';
import { ErrorState } from '../../components/ui/ErrorState';
import { useAppStore } from '../../store/useAppStore';
import { useVisibilityPolling } from '../../lib/networkState';
import {
  Send,
  Paperclip,
  X,
  AlertTriangle,
  CheckCircle2,
  Download,
  Building,
  User,
  Clock,
  PhoneCall,
  Info,
  Trash2,
} from 'lucide-react';

export default function MessagesPage() {
  const isOffline = useAppStore((s) => s.isOffline);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [children, setChildren] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [body, setBody] = useState('');
  const [subject, setSubject] = useState('');
  const [studentId, setStudentId] = useState<number | ''>('');
  const [attachment, setAttachment] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    Promise.allSettled([
      parentAPI.getMessages(),
      parentAPI.getChildren(),
    ])
      .then(([msgRes, chRes]) => {
        if (msgRes.status === 'fulfilled') {
          setMessages(msgRes.value.messages || []);
          setFetchError(null);
        } else {
          console.error('Failed to load messages:', msgRes.reason);
          if (!silent) {
            setFetchError('تعذر تحميل الرسائل والمراسلات. يرجى التحقق من اتصالك بالإنترنت.');
          }
        }
        if (chRes.status === 'fulfilled') {
          const list = Array.isArray(chRes.value) ? chRes.value : (chRes.value as any).data || [];
          setChildren(list);
          if (list.length > 0) {
            setStudentId((prev) => (prev === '' ? list[0].id : prev));
          }
        }
      })
      .catch((err) => {
        console.error('Failed in loadData:', err);
        if (!silent) {
          setFetchError('حدث خطأ أثناء تحميل البيانات.');
        }
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  useVisibilityPolling(() => loadData(true), 20_000);

  // Today's date string in YYYY-MM-DD
  const todayDateStr = new Date().toISOString().slice(0, 10);

  // احتساب عدد الرسائل المرسلة اليوم من رسائل الخادم للحساب بالكامل
  const sentTodayCount = messages.filter(
    (m) => m.is_outgoing && (m.created_at || '').slice(0, 10) === todayDateStr
  ).length;
  const quotaRemaining = Math.max(0, 3 - sentTodayCount);
  const quotaReached = quotaRemaining === 0;

  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleDeleteMessage = async (msgId: number) => {
    if (isOffline) {
      alert('أنت غير متصل بالإنترنت. يتطلب حذف الرسالة اتصالاً نشطاً بالخادم.');
      return;
    }
    if (!window.confirm('هل أنت متأكد من حذف هذه الرسالة من صندوقك؟ لن تُحذف لدى الطرف الآخر.')) {
      return;
    }
    setDeletingId(msgId);
    try {
      await parentAPI.deleteMessage(msgId);
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
    } catch (err: any) {
      console.error('Failed to delete message:', err);
      alert(err?.response?.data?.message || err?.message || 'تعذر حذف الرسالة من صندوقك.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleMarkRead = async (msgId: number) => {
    if (isOffline) return;
    try {
      await parentAPI.markMessageRead(msgId);
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, read_at: new Date().toISOString() } : m))
      );
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit 5MB
    if (file.size > 5 * 1024 * 1024) {
      alert('حجم الملف يتجاوز الحد الأقصى المسموح به (5 ميجابايت)');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Check allowed types
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      alert('يُسمح فقط بملفات الصور (JPG, PNG) أو المستندات (PDF)');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setAttachment(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;

    if (isOffline) {
      setError('أنت غير متصل بالإنترنت. لا يمكن إرسال رسائل جديدة إلا عند توفر الاتصال.');
      return;
    }

    if (quotaReached) {
      setError('عذراً، لقد استنفدت الحد اليومي المسموح به للمراسلة (3 رسائل يومياً). للضرورة اتصل هاتفياً بالإدارة على 95420350.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    const idempotencyKey = crypto.randomUUID();
    const formData = new FormData();
    formData.append('body', body.trim());
    if (subject.trim()) formData.append('subject', subject.trim());
    if (studentId) formData.append('student_id', String(studentId));
    if (attachment) formData.append('attachment', attachment);
    formData.append('idempotency_key', idempotencyKey);

    try {
      await parentAPI.sendMessage(formData, idempotencyKey);
      setBody('');
      setSubject('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSuccessMsg('تم إرسال رسالتك بنجاح إلى إدارة المدرسة.');
      loadData();
    } catch (err: any) {
      console.error('Failed to send message:', err);
      const msg = err?.response?.data?.message || err?.message || 'تعذر إرسال الرسالة، يرجى المحاولة لاحقاً.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" dir="rtl">
        <div className="h-8 w-44 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-20 bg-slate-200 dark:bg-slate-700 rounded-2xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
          <span>الرسائل والمراسلات المباشرة</span>
          <span className="text-sm">💬</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          تواصل حصري وآمن مع إدارة مركب العناية المدرسي (حد رسالة واحدة يومياً)
        </p>
      </div>

      {/* Prominent Direct Admin Phone Call Button (95420350) */}
      <a
        href="tel:95420350"
        className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-3xl shadow-sm hover:opacity-95 transition-all cursor-pointer border border-emerald-500/30"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-white/20 backdrop-blur-md shadow-xs">
            <PhoneCall className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="block text-xs font-bold text-emerald-100">
              التواصل الهاتفي الفوري مع الإدارة
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono font-black text-base tracking-wider">95420350</span>
              <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold">
                خط الإدارة المباشر
              </span>
            </div>
          </div>
        </div>

        <span className="text-xs font-bold px-3 py-1.5 bg-white text-emerald-800 rounded-xl shadow-xs">
          اتصال الآن
        </span>
      </a>

      {/* Success / Error Alerts */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-center justify-between text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Send Message Form or Daily Quota Reached Banner */}
      {quotaReached ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 rounded-3xl p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-slate-950 font-bold shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-extrabold text-sm text-amber-950 dark:text-amber-200">
                تم استهلاك حصة الرسائل لهذا اليوم (3 رسائل يومياً)
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                لقد قمت بإرسال 3 رسائل بنجاح اليوم إلى إدارة المدرسة. يتاح لكل حساب ولي 3 رسائل يومياً كحد أقصى لضمان سرعة الرد والمتابعة.
              </p>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 pt-1">
                في الحالات العاجلة أو الاستفسارات الطارئة، يرجى الاتصال هاتفياً على رقم الإدارة:{' '}
                <a href="tel:95420350" className="underline font-mono">
                  95420350
                </a>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-100 dark:border-slate-700/80 shadow-xs">
          <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-700 pb-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-[#c42e75]" />
              <span>إرسال رسالة إلى إدارة المدرسة</span>
            </h3>
            <span className="text-[11px] font-bold text-[#c42e75] bg-pink-50 dark:bg-pink-950/50 px-2.5 py-0.5 rounded-full">
              متاح: {quotaRemaining} من 3 رسائل اليوم
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {isOffline && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-[11px] font-bold">
                أنت غير متصل بالإنترنت حالياً — يمكنك قراءة الرسائل المحفوظة فقط، ويتوقف الإرسال حتى يعود الاتصال.
              </div>
            )}
            {/* Child Select & Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {children.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                    بخصوص التلميذ:
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#c42e75]"
                  >
                    <option value="">استفسار عام للإدارة</option>
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.section ? `(${c.section})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  الموضوع:
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثال: استفسار حول جدول الأوقات"
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#c42e75]"
                />
              </div>
            </div>

            {/* Body Textarea */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                نص الرسالة:
              </label>
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="اكتب رسالتك أو استفسارك هنا..."
                className="w-full text-xs p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-[#c42e75]"
              />
            </div>

            {/* Attachment Preview & Actions */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,application/pdf"
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>إرفاق ملف (صورة / PDF)</span>
                </button>

                {attachment && (
                  <div className="flex items-center gap-1 px-2.5 py-1 bg-pink-50 dark:bg-pink-950/60 text-[#c42e75] dark:text-pink-300 text-xs rounded-xl font-mono">
                    <span className="truncate max-w-[140px]">{attachment.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="p-0.5 hover:text-rose-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isOffline || submitting || !body.trim()}
                className="px-5 py-2 bg-[#c42e75] hover:bg-[#a92564] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'جارٍ الإرسال...' : 'إرسال للإدارة'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Messages Timeline */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-200 px-1">
          سجل الرسائل ({messages.length})
        </h3>

        {fetchError && messages.length === 0 ? (
          <ErrorState
            title="تعذر تحميل الرسائل"
            message={fetchError}
            onRetry={() => loadData(false)}
          />
        ) : messages.length > 0 ? (
          <div className="space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-3xl border shadow-xs transition-all ${
                  m.is_outgoing
                    ? 'bg-pink-50/40 dark:bg-pink-950/20 border-pink-100 dark:border-pink-900/60 mr-4'
                    : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700/80 ml-4'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`p-1.5 rounded-xl ${
                        m.is_outgoing
                          ? 'bg-[#c42e75] text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {m.is_outgoing ? <User className="w-3.5 h-3.5" /> : <Building className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {m.is_outgoing ? 'رسالتي إلى الإدارة' : (m.sender_name || 'إدارة المدرسة')}
                        </span>
                        {!m.is_outgoing && !m.read_at && (
                          <span className="enaya-badge-amber animate-pulse">جديدة</span>
                        )}
                      </div>
                      {m.student_name && (
                        <span className="text-[10px] text-slate-400 mr-2">
                          (بخصوص: {m.student_name})
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{m.created_at}</span>
                  </span>
                </div>

                {m.subject && (
                  <h5 className="font-extrabold text-xs text-[#c42e75] dark:text-pink-300 mb-1">
                    {m.subject}
                  </h5>
                )}

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {m.body}
                </p>

                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {m.attachment_url && (
                      <a
                        href={m.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 text-[#c42e75] dark:text-pink-300 text-xs font-bold border border-slate-100 dark:border-slate-600 hover:shadow-xs transition-shadow"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>عرض المرفق</span>
                      </a>
                    )}
                    {!m.is_outgoing && !m.read_at && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(m.id)}
                        disabled={isOffline}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تعليم كمقروءة</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteMessage(m.id)}
                    disabled={isOffline || deletingId === m.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors cursor-pointer"
                    title={isOffline ? 'يتطلب اتصالاً بالإنترنت' : 'حذف من صندوقي'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف من صندوقي</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl text-slate-400 text-xs border border-slate-100 dark:border-slate-700">
            لا توجد رسائل سابقة. يمكنك إرسال أي استفسار أو ملاحظة مباشرة للإدارة عبر النموذج أعلاه.
          </div>
        )}
      </div>
    </div>
  );
}
