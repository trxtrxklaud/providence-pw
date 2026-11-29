import React, { useState } from 'react';
import { PlusCircle, Upload, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { teacherAPI, type TeacherSection } from '@/services/teacherApi';

interface AddExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: TeacherSection[];
  onSuccess?: () => void;
}

const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export default function AddExerciseModal({
  isOpen,
  onClose,
  sections,
  onSuccess,
}: AddExerciseModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [sectionId, setSectionId] = useState<number | ''>(sections[0]?.id ?? '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [file, setFile] = useState<File | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const selected = e.target.files?.[0];
    if (!selected) {
      setFile(null);
      return;
    }

    if (!ALLOWED_MIME_TYPES.includes(selected.type)) {
      setErrorMsg('نوع الملف غير مدعوم. الأنواع المسموحة: PDF أو PNG أو JPG فقط.');
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setErrorMsg('حجم الملف يتجاوز الحد الأقصى المسموح (10 ميغابايت).');
      setFile(null);
      return;
    }

    setFile(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    // التحقق من الحقول
    if (!title.trim() || title.trim().length < 3) {
      setErrorMsg('عنوان التمرين إجباري (3 أحرف على الأقل).');
      return;
    }
    if (!subject.trim()) {
      setErrorMsg('يرجى تحديد المادة التعليمية.');
      return;
    }
    if (!sectionId) {
      setErrorMsg('يرجى اختيار القسم المسند.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('subject', subject.trim());
      formData.append('section_id', String(sectionId));
      formData.append('date', date);
      if (file) {
        formData.append('attachment', file);
      }

      await teacherAPI.addExercise(formData);
      setSuccessMsg('تمت إضافة ونشر التمرين بنجاح.');
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1300);
    } catch (err: any) {
      // إذا كان الـ endpoint غير مفعل بعد على الـ backend، اعرض رسالة واضحة
      const serverMsg = err?.response?.data?.message;
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        setErrorMsg('واجهة المعلم جاهزة، وبانتظار تفعيل مسار إضافة التمارين خادمياً (POST /mobile/teacher/sections/{id}/exercises).');
      } else {
        setErrorMsg(serverMsg || 'تعذّر إرسال التمرين. يرجى المحاولة لاحقاً.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-100 animate-in fade-in zoom-in-95" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">إضافة تمرين جديد</h3>
              <p className="text-xs text-slate-400">خاص بالمعلم — نشر سلسلة تمارين للقسم</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* عنوان التمرين */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              عنوان التمرين <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: سلسلة تمارين الحساب الذهني — الأسبوع 4"
              className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* المادة */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                المادة <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="رياضيات، قراءة، إيقاظ..."
                className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
              />
            </div>

            {/* القسم */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                القسم المسند <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={sectionId}
                onChange={(e) => setSectionId(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
              >
                {sections.length === 0 ? (
                  <option value="">لا توجد أقسام مسندة</option>
                ) : (
                  sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.level ? `${sec.level} - ${sec.name}` : sec.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* التاريخ والوصف */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">الوصف أو التعليمات (اختياري)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ملاحظات توجيهية للتلاميذ..."
              className="w-full border border-slate-200 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
            />
          </div>

          {/* المرفق مع فحص MIME */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              مرفق التمرين (PDF أو صورة JPG/PNG — بحد أقصى 10MB)
            </label>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center hover:border-blue-400 transition-colors bg-slate-50/50">
              <input
                type="file"
                id="exercise-file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={handleFileChange}
                className="hidden"
              />
              <label
                htmlFor="exercise-file"
                className="flex flex-col items-center justify-center cursor-pointer gap-1.5"
              >
                <Upload className="w-5 h-5 text-slate-400" />
                <span className="text-xs font-semibold text-blue-600">
                  {file ? file.name : 'اضغط لاختيار ملف من جهازك'}
                </span>
                <span className="text-[10px] text-slate-400">PDF, PNG, JPG (حتى 10MB)</span>
              </label>
            </div>
          </div>

          {/* تنبيهات الخطأ والنجاح */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            >
              {submitting ? 'جارٍ النشر...' : 'نشر التمرين للقسم'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
