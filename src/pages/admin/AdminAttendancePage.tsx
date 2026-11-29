import { useState, useEffect, useCallback } from 'react';
import adminService, { type AdminSection } from '@/services/adminService';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { 
  Calendar, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  Users
} from 'lucide-react';
import EmptyState from '@/components/EmptyState';
import { SkeletonList } from '@/components/Skeleton';

interface AttendanceRow {
  id: number;
  enrollment_id: number;
  section_id: number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  note?: string;
  enrollment?: {
    id: number;
    student?: {
      id: number;
      first_name: string;
      last_name: string;
      student_code: string;
    };
  };
  section?: {
    id: number;
    name: string;
    level?: { id: number; name: string };
  };
  recorder?: {
    id: number;
    first_name: string;
    last_name: string;
    username: string;
  };
}

export default function AdminAttendancePage() {
  const [records, setRecords] = useState<AttendanceRow[]>([]);
  const [sections, setSections] = useState<AdminSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  // Load sections list once
  useEffect(() => {
    adminService.getSections()
      .then((data) => setSections(Array.isArray(data) ? data : []))
      .catch((err) => console.error('Failed to load sections:', err));
  }, []);

  const fetchAttendance = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, any> = {
        page,
        per_page: 25,
      };

      if (selectedDate) params.date = selectedDate;
      if (selectedSectionId !== 'all') params.section_id = Number(selectedSectionId);
      if (selectedStatus !== 'all') params.status = selectedStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await adminService.getAttendance(params);
      const paginated = res?.data || res;
      const rows = Array.isArray(paginated?.data) ? paginated.data : (Array.isArray(paginated) ? paginated : []);

      setRecords(rows);
      setCurrentPage(paginated?.current_page || 1);
      setTotalPages(paginated?.last_page || 1);
      setTotalRecords(paginated?.total || rows.length);
    } catch (err: any) {
      console.error('Failed to load admin attendance records:', err);
      setError('تعذر تحميل سجلات الحضور. تحقق من اتصال الخادم وأعد المحاولة.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedSectionId, selectedStatus, searchQuery]);

  useEffect(() => {
    fetchAttendance(1);
  }, [fetchAttendance]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return (
          <Badge variant="success" size="sm">
            <CheckCircle2 className="w-3 h-3 ml-1" /> حاضر
          </Badge>
        );
      case 'late':
        return (
          <Badge variant="warning" size="sm">
            <Clock className="w-3 h-3 ml-1" /> متأخر
          </Badge>
        );
      case 'excused':
        return (
          <Badge variant="info" size="sm">
            <AlertCircle className="w-3 h-3 ml-1" /> معذور
          </Badge>
        );
      case 'absent':
      default:
        return (
          <Badge variant="danger" size="sm">
            <XCircle className="w-3 h-3 ml-1" /> غائب
          </Badge>
        );
    }
  };

  const statusCounts = records.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-6 h-6 text-purple-700" />
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">سجل الحضور والغياب</h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            متابعة فورية للحضور والغياب اليومي المسجل بواسطة المعلمين عبر كافة الأقسام.
          </p>
        </div>
        <button
          onClick={() => fetchAttendance(currentPage)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث السجل</span>
        </button>
      </div>

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5 bg-slate-50/70 border-slate-200">
          <span className="text-xl font-black text-slate-900 font-mono">{totalRecords}</span>
          <p className="text-xs font-bold text-slate-500 mt-0.5">إجمالي السجلات</p>
        </Card>
        <Card className="p-3.5 bg-rose-50/70 border-rose-200">
          <span className="text-xl font-black text-rose-700 font-mono">{statusCounts['absent'] || 0}</span>
          <p className="text-xs font-bold text-rose-800/80 mt-0.5">حالات الغياب في الصفحة</p>
        </Card>
        <Card className="p-3.5 bg-amber-50/70 border-amber-200">
          <span className="text-xl font-black text-amber-700 font-mono">{statusCounts['late'] || 0}</span>
          <p className="text-xs font-bold text-amber-800/80 mt-0.5">حالات التأخر في الصفحة</p>
        </Card>
        <Card className="p-3.5 bg-emerald-50/70 border-emerald-200">
          <span className="text-xl font-black text-emerald-700 font-mono">{statusCounts['present'] || 0}</span>
          <p className="text-xs font-bold text-emerald-800/80 mt-0.5">حالات الحضور في الصفحة</p>
        </Card>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 pb-2 border-b border-slate-100">
          <Filter className="w-4 h-4 text-purple-600" />
          <span>تصفية وتحديد السجلات</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Date Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">التاريخ</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:border-purple-600 outline-none"
            />
          </div>

          {/* 2. Section Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">القسم</label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:border-purple-600 outline-none"
            >
              <option value="all">كافة الأقسام</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.level?.name ? `${s.level.name} - ` : ''}{s.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">الحالة</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:border-purple-600 outline-none"
            >
              <option value="all">كافة الحالات</option>
              <option value="absent">غائب</option>
              <option value="late">متأخر</option>
              <option value="present">حاضر</option>
              <option value="excused">معذور</option>
            </select>
          </div>

          {/* 4. Student Search */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">بحث عن تلميذ</label>
            <div className="relative">
              <input
                type="text"
                placeholder="اسم التلميذ أو معرّفه..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-8 pl-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:border-purple-600 outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
            </div>
          </div>
        </div>
      </Card>

      {/* Main Records Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6">
            <SkeletonList count={6} />
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <p className="text-sm font-bold text-slate-800">{error}</p>
            <button
              onClick={() => fetchAttendance(currentPage)}
              className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold hover:bg-purple-800 cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="w-10 h-10" />}
              title="لا توجد سجلات حضور مطابقة"
              message="لم يتم العثور على أي تسجيلات حضور تطابق خيارات التصفية المحددة."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-4">التلميذ</th>
                  <th className="py-3 px-4">القسم والمستوى</th>
                  <th className="py-3 px-4">الحالة</th>
                  <th className="py-3 px-4">الملاحظات وتتبع التعديل</th>
                  <th className="py-3 px-4">سُجل بواسطة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => {
                  const student = r.enrollment?.student;
                  const studentName = student
                    ? `${student.first_name} ${student.last_name}`
                    : 'تلميذ غير معروف';
                  const sectionInfo = r.section
                    ? `${r.section.level?.name ? r.section.level.name + ' - ' : ''}${r.section.name}`
                    : 'قسم غير محدد';
                  const recorderName = r.recorder
                    ? `${r.recorder.first_name} ${r.recorder.last_name}`.trim() || r.recorder.username
                    : 'النظام';

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700 whitespace-nowrap">
                        {r.date}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{studentName}</div>
                        {student?.student_code && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {student.student_code}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                        {sectionInfo}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getStatusBadge(r.status)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 max-w-xs break-words">
                        {r.note || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                        {recorderName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3.5 border-t border-slate-100 bg-slate-50/50 text-xs">
            <span className="text-slate-500">
              الصفحة <span className="font-bold text-slate-800">{currentPage}</span> من <span className="font-bold text-slate-800">{totalPages}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => fetchAttendance(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 font-bold flex items-center gap-1"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>
              <button
                onClick={() => fetchAttendance(currentPage + 1)}
                disabled={currentPage >= totalPages || loading}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 font-bold flex items-center gap-1"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
