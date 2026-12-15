import { useEffect, useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { teacherAPI, type TeacherSection, type SectionStudent } from '../../services/teacherApi';
import {
  Users,
  Search,
  GraduationCap,
  Camera,
} from 'lucide-react';
import SectionCaptureModal from '@/components/teacher/SectionCaptureModal';
import ChildSpaceButton from '@/components/ChildSpaceButton';

export default function TeacherStudentsPage() {
  const { user } = useAuthStore();
  const isFemale = user?.gender === 'female' || (user as any)?.role === 'teacher_female';

  const [sections, setSections] = useState<TeacherSection[]>([]);
  const [selectedSection, setSelectedSection] = useState<TeacherSection | null>(null);
  const [students, setStudents] = useState<SectionStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isCaptureModalOpen, setIsCaptureModalOpen] = useState(false);

  useEffect(() => {
    teacherAPI
      .getSections()
      .then((data) => {
        setSections(data);
        if (data.length > 0) {
          setSelectedSection(data[0]);
        }
      })
      .catch((err) => console.error('Failed to load teacher sections:', err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedSection) return;
    setLoading(true);
    teacherAPI
      .getSectionStudents(selectedSection.id)
      .then((roster) => setStudents(roster))
      .catch((err) => console.error('Failed to load roster:', err))
      .finally(() => setLoading(false));
  }, [selectedSection]);

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.student_code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-5" dir="rtl">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>قوائم التلاميذ والصفوف</span>
            <Users className={`w-5 h-5 ${isFemale ? 'text-[#4f8a14]' : 'text-[#1f7fb5]'}`} />
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            استعراض بيانات وقوائم التلاميذ في أقسامك المسندة
          </p>
        </div>
      </div>

      {/* Sections Selector */}
      {sections.length > 0 && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              اختر القسم:
            </span>
            {selectedSection && (
              <button
                type="button"
                onClick={() => setIsCaptureModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>تصوير واجب/سبورة</span>
              </button>
            )}
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
            {sections.map((sec) => (
              <button
                key={sec.id}
                onClick={() => setSelectedSection(sec)}
                className={`flex items-center gap-2 py-2 px-3.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  selectedSection?.id === sec.id
                    ? isFemale
                      ? 'bg-gradient-to-r from-[#4f8a14] to-[#6aa82a] text-white shadow-md'
                      : 'bg-gradient-to-r from-[#1f7fb5] to-[#3fa3dc] text-white shadow-md'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{sec.level} — {sec.name}</span>
                <span className="text-[10px] opacity-80">({sec.students_count} تلميذ)</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unlinked teacher or no sections assigned notice */}
      {!loading && sections.length === 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
          حساب المعلم غير مربوط بسجل موظف، أو لا توجد أقسام مسندة لهذه السنة.
          راجع الإدارة لتفعيل الحساب.
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث بالاسم أو برقم التلميذ..."
          className="w-full pr-10 pl-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1f7fb5]"
        />
      </div>

      {/* Students List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      ) : filteredStudents.length > 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-4 border border-slate-200/80 dark:border-slate-700/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-400">
            <span>التلميذ</span>
            <span>الرمز المدرسي</span>
          </div>

          {filteredStudents.map((st, idx) => (
            <div
              key={st.enrollment_id}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-700/40 hover:bg-slate-100/80 transition-colors flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-600 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 shrink-0">
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                    {st.name}
                  </h4>
                  <span className="text-[10px] text-slate-400">
                    رقم التسجيل: {st.enrollment_id}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ChildSpaceButton childId={st.student_id} basePath="/teacher/kids" />
                <span className="font-mono text-xs font-bold px-2.5 py-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300">
                  {st.student_code}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : sections.length > 0 ? (
        <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 text-slate-400 text-xs">
          لا يوجد تلاميذ يطابقون البحث في هذا القسم.
        </div>
      ) : null}
      {/* نافذة تصوير واجب / سبورة للقسم */}
      {selectedSection && (
        <SectionCaptureModal
          isOpen={isCaptureModalOpen}
          onClose={() => setIsCaptureModalOpen(false)}
          section={selectedSection}
        />
      )}
    </div>
  );
}
