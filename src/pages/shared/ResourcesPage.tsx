import { useEffect, useState } from 'react';
import { BookOpen, FileText, Download } from 'lucide-react';
import { getActiveEnrollment } from '@/utils/enrollment';
import { parentAPI } from '@/services/parentApi';
import adminService, { type AdminSection } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import EmptyState from '@/components/EmptyState';

const loadPwaDb = () => import('@/db/pwaDb').then((m) => m.default);

interface ResourceItem {
  id: number;
  section_id: number;
  subject: string;
  title: string;
  description?: string;
  file_url?: string;
  created_at: string;
}

interface ChildSectionRef {
  childId: number;
  childName: string;
  sectionId?: number;
  sectionName: string;
  levelName: string;
}

export default function ResourcesPage() {
  const { user } = useAuthStore();
  const [childrenSections, setChildrenSections] = useState<ChildSectionRef[]>([]);
  const [adminSections, setAdminSections] = useState<AdminSection[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const roleName = typeof user?.role === 'string' ? user.role : (user?.role as any)?.name || 'parent';
  const isParent = roleName === 'parent';

  // 1. جلب أقسام التلميذ / الأبناء للسنة النشطة 2026-2027
  useEffect(() => {
    setLoading(true);
    if (isParent) {
      parentAPI
        .getChildren()
        .then((children) => {
          const list: ChildSectionRef[] = (children || []).map((c: any) => {
            const act = getActiveEnrollment(c.enrollments) || c.activeEnrollment;
            return {
              childId: c.id,
              childName: c.name,
              sectionId: act?.section_id || act?.section?.id || c.section_id || 1,
              sectionName: act?.section?.name || act?.section || c.section || 'أ',
              levelName: act?.level?.name || act?.level || c.level || 'السنة الأولى',
            };
          });
          setChildrenSections(list);
          if (list.length > 0 && list[0].sectionId) {
            setSelectedSectionId(list[0].sectionId);
          }
        })
        .catch(() => {
          setError('تعذّر تحميل بيانات الأبناء والأقسام.');
        })
        .finally(() => setLoading(false));
    } else {
      adminService
        .getSections()
        .then((secs) => {
          setAdminSections(secs);
          if (secs.length > 0) {
            setSelectedSectionId(secs[0].id);
          }
        })
        .catch(() => {
          setError('تعذّر تحميل الأقسام.');
        })
        .finally(() => setLoading(false));
    }
  }, [isParent]);

  // 2. جلب الموارد والتمارين الحقيقية المخصصة للقسم المختار فقط
  useEffect(() => {
    if (!selectedSectionId) {
      setResources([]);
      return;
    }

    setLoading(true);
    setError(null);

    loadPwaDb()
      .then((pwaDb) =>
        Promise.all([
          pwaDb.getResources(selectedSectionId),
          pwaDb.getExercises(selectedSectionId),
        ])
      )
      .then(([dbRes, dbExs]) => {
        const combined: ResourceItem[] = [
          ...dbRes.map((r) => ({
            id: r.id,
            section_id: r.section_id,
            subject: 'مورد تعليمي',
            title: r.title,
            description: `مُعدّ من طرف: ${r.created_by}`,
            file_url: r.file_path,
            created_at: r.created_at,
          })),
          ...dbExs.map((e) => ({
            id: 1000 + e.id,
            section_id: e.section_id,
            subject: e.subject || 'تمرين مدرسي',
            title: e.title,
            description: e.description,
            file_url: e.attachment ? `/resources/${e.attachment}` : undefined,
            created_at: e.created_at,
          })),
        ];
        setResources(combined);
      })
      .catch(() => {
        setResources([]);
      })
      .finally(() => setLoading(false));
  }, [selectedSectionId]);

  return (
    <div className="max-w-4xl mx-auto space-y-5 p-4" dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3 bg-white p-4 rounded-3xl border border-slate-100 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-900">الموارد والتمارين التعليمية</h1>
          <p className="text-xs text-slate-500">
            السنة الدراسية النشطة 2026-2027 — معروضة حصراً حسب القسم
          </p>
        </div>
      </div>

      {/* محدد الأقسام حسب الأبناء (للولي) أو أقسام المدرسة (للإدارة) */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-slate-700">
          {isParent ? 'اختر الابن والقسم لعرض موارده الخاصة:' : 'اختر القسم المدرسي:'}
        </label>

        {isParent ? (
          childrenSections.length === 0 && !loading ? (
            <p className="text-xs text-slate-400">لا يوجد أبناء مسجلون بأقسام نشطة في هذه السنة.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {childrenSections.map((cs) => {
                const isSelected = selectedSectionId === cs.sectionId;
                return (
                  <button
                    key={`${cs.childId}-${cs.sectionId}`}
                    onClick={() => cs.sectionId && setSelectedSectionId(cs.sectionId)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cs.childName}</span>
                    <span className="opacity-70 mr-1.5">
                      ({cs.levelName ? `${cs.levelName} - ` : ''}{cs.sectionName})
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          <select
            value={selectedSectionId ?? ''}
            onChange={(e) => setSelectedSectionId(Number(e.target.value))}
            className="w-full border border-slate-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 bg-white"
          >
            {adminSections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.level?.name ? `${sec.level.name} - ${sec.name}` : sec.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* قائمة الموارد أو الـ Empty State الحقيقي */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 bg-slate-100 rounded-3xl" />
          <div className="h-20 bg-slate-100 rounded-3xl" />
        </div>
      ) : error ? (
        <EmptyState
          icon="⚠️"
          title="تنبيه"
          message={error}
        />
      ) : resources.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center space-y-3 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center text-3xl">
            📚
          </div>
          <h2 className="text-base font-black text-slate-900">لا توجد موارد تعليمية لهذا القسم</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            لم يقم معلمو هذا القسم بنشر سلاسل تمارين أو وثائق تعليمية حتى الآن في السنة النشطة 2026-2027. سيتم إشعاركم فور إضافة أي مادة دراسية.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {resources.map((item) => (
            <div
              key={item.id}
              className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-400">{item.subject}</p>
                </div>
              </div>
              {item.file_url && (
                <a
                  href={item.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
