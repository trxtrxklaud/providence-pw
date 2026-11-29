import { Clock, ArrowLeft, UserCheck, Trash2 } from 'lucide-react';
import { formatGradeStatus } from '@/utils/exportUtils';

export interface ResultAuditEntry {
  id: number;
  result_id?: number;
  event_type: string;
  old_score: number | null;
  new_score: number | null;
  old_status: string | null;
  new_status: string | null;
  actor_type: string | null;
  actor_id: number | null;
  actor_name?: string | null;
  reason: string | null;
  meta?: Record<string, unknown> | null;
  created_at: string | null;
}

const EVENT_LABELS: Record<string, { label: string; badge: string }> = {
  created: { label: 'إنشاء مسودة', badge: 'bg-slate-100 text-slate-700' },
  updated: { label: 'تعديل العلامة', badge: 'bg-blue-50 text-blue-700' },
  submitted: { label: 'إرسال للمراجعة', badge: 'bg-indigo-50 text-indigo-700' },
  recalled: { label: 'إلغاء الإرسال من المعلّم', badge: 'bg-amber-50 text-amber-700' },
  published: { label: 'اعتماد ونشر للوليّ', badge: 'bg-emerald-50 text-emerald-700' },
  returned: { label: 'إرجاع للمعلّم', badge: 'bg-orange-50 text-orange-700' },
  cancelled: { label: 'إلغاء العدد', badge: 'bg-rose-50 text-rose-700' },
  deleted: { label: 'محذوف (حذف ناعم)', badge: 'bg-rose-100 text-rose-800 border border-rose-300' },
};

const ACTOR_TYPE_LABELS: Record<string, string> = {
  teacher: 'المعلّم',
  primary_admin: 'المدير الرئيسي',
  mobile_admin: 'إدارة فرعية',
  system: 'النظام',
};

export default function ResultAuditTimeline({
  audits,
  loading = false,
}: {
  audits: ResultAuditEntry[];
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="py-8 text-center text-xs font-semibold text-slate-400">
        جاري تحميل سجل التدقيق...
      </div>
    );
  }

  if (audits.length === 0) {
    return (
      <div className="py-8 text-center text-xs font-semibold text-slate-400">
        لا توجد حركات مسجلة في سجل التدقيق بعد.
      </div>
    );
  }

  return (
    <div className="space-y-3" dir="rtl">
      {audits.map((entry) => {
        const eventMeta = EVENT_LABELS[entry.event_type] || {
          label: entry.event_type,
          badge: 'bg-slate-100 text-slate-700',
        };
        const actorName =
          entry.actor_name ||
          (typeof entry.meta?.actor_name === 'string' ? entry.meta.actor_name : null) ||
          'غير محدد';
        const actorRoleLabel = ACTOR_TYPE_LABELS[entry.actor_type || ''] || entry.actor_type || 'مستخدم';
        const isDeleted = entry.event_type === 'deleted';

        return (
          <div
            key={entry.id}
            className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
              isDeleted
                ? 'bg-rose-50/60 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800'
                : 'bg-slate-50/80 border-slate-100 dark:bg-slate-900/60 dark:border-slate-700'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-lg font-bold inline-flex items-center gap-1 ${eventMeta.badge}`}>
                  {isDeleted && <Trash2 className="w-3 h-3" />}
                  {eventMeta.label}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-semibold">
                  <UserCheck className="w-3.5 h-3.5 text-purple-600" />
                  {actorName} ({actorRoleLabel})
                </span>
              </div>
              {entry.created_at && (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400" dir="ltr">
                  <Clock className="w-3 h-3" />
                  {entry.created_at}
                </span>
              )}
            </div>

            {(entry.old_score !== null || entry.new_score !== null) && (
              <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200 font-bold">
                <span>العلامة:</span>
                {entry.old_score !== null ? (
                  <>
                    <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      {entry.old_score} / 20
                    </span>
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                  </>
                ) : null}
                <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                  {entry.new_score ?? '—'} / 20
                </span>
              </div>
            )}

            {(entry.old_status || entry.new_status) && entry.old_status !== entry.new_status && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>الحالة:</span>
                <span>{entry.old_status ? formatGradeStatus(entry.old_status) : 'جديد'}</span>
                <ArrowLeft className="w-3 h-3" />
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {formatGradeStatus(entry.new_status)}
                </span>
              </div>
            )}

            {entry.reason && (
              <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                <span className="font-bold text-slate-500 ml-1">السبب:</span>
                {entry.reason}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
