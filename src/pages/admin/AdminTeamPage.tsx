import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Copy,
  Check,
  Edit3,
  Power,
  KeyRound,
  Trash2,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  adminService,
  type MobileAdminMember,
  type MobileAdminRolePreset,
} from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';

export default function AdminTeamPage() {
  const { isPrimaryAdmin } = useAuthStore();
  const [members, setMembers] = useState<MobileAdminMember[]>([]);
  const [rolePresets, setRolePresets] = useState<Record<string, MobileAdminRolePreset>>({});
  const [allowedPermissions, setAllowedPermissions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  // Add / Edit modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingMember, setEditingMember] = useState<MobileAdminMember | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roleKey, setRoleKey] = useState('absence_officer');
  const [customLabel, setCustomLabel] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // One-time temporary password modal
  const [tempPasswordModal, setTempPasswordModal] = useState<{
    memberName: string;
    username: string;
    phone: string | null;
    temporaryPassword: string;
    title: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<MobileAdminMember | null>(null);
  const [deleteConfirmedCheck, setDeleteConfirmedCheck] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getTeamMembers();
      setMembers(res.members || []);
      setRolePresets(res.role_presets || {});
      setAllowedPermissions(res.allowed_permissions || {});
      setForbidden(false);
    } catch (err: any) {
      if (err?.response?.status === 403) {
        setForbidden(true);
      } else {
        setError(err?.response?.data?.message || 'تعذّر تحميل بيانات فريق الإدارة.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const applyRolePreset = (key: string, presetsMap = rolePresets) => {
    setRoleKey(key);
    const preset = presetsMap[key];
    if (preset) {
      setSelectedPermissions([...preset.permissions]);
      setCustomLabel(preset.label);
    }
  };

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setUsername('');
    setPhone('');
    setEmail('');
    setFormError(null);
    const defaultRole = 'absence_officer';
    setRoleKey(defaultRole);
    const preset = rolePresets[defaultRole];
    setSelectedPermissions(preset ? [...preset.permissions] : [
      'manage_attendance',
      'view_parents_students',
    ]);
    setCustomLabel(preset?.label || 'مسؤول الغياب');
    setShowFormModal(true);
  };

  const openEditModal = (m: MobileAdminMember) => {
    setEditingMember(m);
    setName(m.name);
    setUsername(m.username);
    setPhone(m.phone || '');
    setEmail(m.email || '');
    setRoleKey(m.role_key);
    setCustomLabel(m.role_label);
    setSelectedPermissions([...(m.permissions || [])]);
    setFormError(null);
    setShowFormModal(true);
  };

  const togglePermission = (permKey: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]
    );
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !username.trim()) {
      setFormError('الاسم الكامل واسم المستخدم حقلان إجباريان.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        username: username.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        role_key: roleKey,
        role_label: customLabel.trim() || rolePresets[roleKey]?.label || 'عضو إدارة',
        permissions: selectedPermissions,
      };

      if (editingMember) {
        await adminService.updateTeamMember(editingMember.id, payload);
        setShowFormModal(false);
        showToast('تم تحديث بيانات العضو وصلاحياته فوراً.');
        await loadTeam();
      } else {
        const res = await adminService.createTeamMember(payload);
        setShowFormModal(false);
        setCopied(false);
        setTempPasswordModal({
          memberName: res.member.name,
          username: res.member.username,
          phone: res.member.phone,
          temporaryPassword: res.temporary_password,
          title: 'تم إنشاء حساب العضو بنجاح',
        });
        await loadTeam();
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (err?.response?.data?.errors
          ? Object.values(err.response.data.errors).flat().join(' — ')
          : null) ||
        'تعذّر حفظ بيانات العضو.';
      setFormError(String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (m: MobileAdminMember) => {
    try {
      const res = await adminService.toggleTeamMemberStatus(m.id);
      showToast(res.message);
      await loadTeam();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر تغيير حالة الحساب.');
    }
  };

  const handleResetPassword = async (m: MobileAdminMember) => {
    try {
      const res = await adminService.resetTeamMemberPassword(m.id);
      setCopied(false);
      setTempPasswordModal({
        memberName: res.member.name,
        username: res.member.username,
        phone: res.member.phone,
        temporaryPassword: res.temporary_password,
        title: 'تمت إعادة تعيين كلمة السر المؤقتة',
      });
      await loadTeam();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر إعادة تعيين كلمة السر.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !deleteConfirmedCheck) return;
    setSubmitting(true);
    try {
      const res = await adminService.deleteTeamMember(deleteTarget.id);
      setDeleteTarget(null);
      setDeleteConfirmedCheck(false);
      showToast(res.message);
      await loadTeam();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذّر حذف حساب العضو.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyTempPassword = async () => {
    if (!tempPasswordModal) return;
    try {
      await navigator.clipboard.writeText(tempPasswordModal.temporaryPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!isPrimaryAdmin() || forbidden) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 shadow-xs max-w-xl mx-auto space-y-3" dir="rtl">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/60 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <p className="text-sm font-black text-slate-900 dark:text-white">
          هذا القسم مخصص للمدير الرئيسي فقط
        </p>
        <p className="text-xs text-slate-500 leading-relaxed">
          إدارة فريق الإدارة والصلاحيات محصورة بحساب المدير الرئيسي للمؤسسة.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5" dir="rtl">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold shadow-xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Card */}
      <div className="rounded-3xl bg-[#0e0e16] border border-white/10 text-white p-5 shadow-xl shadow-slate-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-white">
              فريق الإدارة والصلاحيات
            </h1>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              إدارة الحسابات الإدارية الفرعية وتحديد صلاحيات كل عضو بدقة دون المساس بالمنصة الأم
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openAddModal}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-amber-950 text-xs font-black flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>إضافة عضو إدارة</span>
          </button>

          <button
            onClick={() => void loadTeam()}
            disabled={loading}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors cursor-pointer"
            title="تحديث القائمة"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary Admin fixed card */}
      <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-300/70 dark:border-amber-500/40 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500 text-amber-950 font-black text-sm flex items-center justify-center shrink-0">
            م
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-slate-900 dark:text-white">
                المدير الرئيسي (حساب المؤسسة الأساسي)
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-amber-950">
                كامل الصلاحيات
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              حساب محمي دائماً — يملك جميع الصلاحيات الإدارية ولا يمكن تعطيله أو حذفه.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-950/60 px-3 py-1 rounded-full self-start sm:self-center">
          نشط دائماً
        </span>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs font-bold text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Team Members Table / Cards */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200/80 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">
            الأعضاء الإداريون الفرعيون ({members.length})
          </h2>
        </div>

        {loading && members.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            جارٍ تحميل قائمة أعضاء الإدارة...
          </div>
        ) : members.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              لا يوجد أعضاء إدارة فرعيون مسجلون حالياً
            </p>
            <p className="text-xs text-slate-400">
              اضغط على «إضافة عضو إدارة» لإنشاء حساب مساعد مدير أو مكلف بالحضور أو الرسائل.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700">
                <tr>
                  <th className="p-3.5 text-right text-xs font-black text-slate-600 dark:text-slate-300">الاسم</th>
                  <th className="p-3.5 text-right text-xs font-black text-slate-600 dark:text-slate-300">بيانات الدخول</th>
                  <th className="p-3.5 text-right text-xs font-black text-slate-600 dark:text-slate-300">الدور والصلاحيات</th>
                  <th className="p-3.5 text-center text-xs font-black text-slate-600 dark:text-slate-300">الحالة</th>
                  <th className="p-3.5 text-right text-xs font-black text-slate-600 dark:text-slate-300">آخر دخول</th>
                  <th className="p-3.5 text-center text-xs font-black text-slate-600 dark:text-slate-300">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="p-3.5">
                      <div className="font-extrabold text-sm text-slate-900 dark:text-white">{m.name}</div>
                      {m.must_change_password && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                          بانتظار تغيير كلمة السر المؤقتة
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-xs font-mono text-slate-600 dark:text-slate-300" dir="ltr">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{m.username}</div>
                      {m.phone && <div className="text-slate-500">{m.phone}</div>}
                    </td>
                    <td className="p-3.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200/60 mb-1">
                        {m.role_label}
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(m.effective_permissions || []).map((perm) => (
                          <span
                            key={perm}
                            className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                          >
                            {allowedPermissions[perm] || perm}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5 text-center">
                      {m.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          نشط
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-100 text-rose-800">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                          موقوف
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-xs text-slate-500 font-mono" dir="ltr">
                      {m.last_login_at
                        ? new Date(m.last_login_at).toLocaleString('ar-TN', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : 'لم يسجل الدخول بعد'}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => openEditModal(m)}
                          className="p-2 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="تعديل بيانات وصلاحيات العضو"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => void handleToggleStatus(m)}
                          className={`p-2 rounded-xl transition-colors cursor-pointer ${
                            m.is_active
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={m.is_active ? 'إيقاف الحساب فوراً' : 'إعادة تفعيل الحساب'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => void handleResetPassword(m)}
                          className="p-2 rounded-xl text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                          title="إعادة تعيين كلمة سر مؤقتة جديدة"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setDeleteTarget(m);
                            setDeleteConfirmedCheck(false);
                          }}
                          className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف الحساب نهائياً"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Member Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {editingMember ? `تعديل حساب: ${editingMember.name}` : 'إضافة عضو إدارة جديد'}
              </h3>
              <button
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الاسم الكامل للعضو *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: سفيان بن علي"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    معرّف الدخول (Username) *
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="soufiane.admin"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-800"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رقم الهاتف (اختياري للدخول)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="55112233"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-800"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الدور الوظيفي (Preset) *
                  </label>
                  <select
                    value={roleKey}
                    onChange={(e) => applyRolePreset(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-2xl px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 font-bold"
                  >
                    {Object.entries(rolePresets).map(([key, preset]) => (
                      <option key={key} value={key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Granular Permissions Checkboxes */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200">
                    الصلاحيات الممنوحة لهذا العضو:
                  </label>
                  <span className="text-[11px] text-slate-500">
                    ({selectedPermissions.length} صلاحية محددة)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                  {Object.entries(allowedPermissions).map(([permKey, permLabel]) => {
                    const checked = selectedPermissions.includes(permKey);
                    return (
                      <label
                        key={permKey}
                        className={`flex items-center gap-2.5 p-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-300 border border-amber-300/60'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(permKey)}
                          className="rounded text-amber-500 focus:ring-amber-500"
                        />
                        <span>{permLabel}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">
                  ملاحظة: صلاحية «عرض فقط (بدون تعديل)» تمنع أي إجراء إضافة أو تعديل أو رد حتى وإن كانت الصفحة ظاهرة.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-amber-950 text-xs font-black shadow-md shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'جارٍ الحفظ...'
                    : editingMember
                    ? 'حفظ التعديلات'
                    : 'إنشاء الحساب وتوليد كلمة السر المؤقتة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-Time Temporary Password Modal */}
      {tempPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-amber-400 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {tempPasswordModal.title}
                </h3>
                <p className="text-xs text-slate-500">
                  العضو: <strong className="text-slate-800 dark:text-slate-200">{tempPasswordModal.memberName}</strong>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300 space-y-2">
              <p className="text-xs font-extrabold text-amber-900">
                ⚠️ تنبيه أمني هام: كلمة السر المؤقتة تُعرض الآن لمرة واحدة فقط ولن يمكن استرجاعها لاحقاً.
              </p>
              <div className="text-xs text-slate-700 space-y-1 pt-1">
                <div>
                  معرّف الدخول (البريد/المعرف في شاشة الدخول):{' '}
                  <strong className="font-mono text-slate-900" dir="ltr">
                    {tempPasswordModal.username}
                  </strong>
                </div>
                {tempPasswordModal.phone && (
                  <div>
                    أو رقم الهاتف:{' '}
                    <strong className="font-mono text-slate-900" dir="ltr">
                      {tempPasswordModal.phone}
                    </strong>
                  </div>
                )}
              </div>

              <div className="mt-3 p-3 rounded-xl bg-white border border-amber-400 flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold">
                    كلمة السر المؤقتة (تُكتب في خانة رقم الدخول/كلمة السر):
                  </span>
                  <span className="font-mono text-lg font-black tracking-wider text-slate-900" dir="ltr">
                    {tempPasswordModal.temporaryPassword}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyTempPassword}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-amber-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTempPasswordModal(null)}
              className="w-full py-3 rounded-2xl bg-[#0e0e16] text-amber-400 text-xs font-black cursor-pointer"
            >
              تم النسخ — إغلاق النافذة
            </button>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تأكيد الحذف النهائي لحساب العضو
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                أنت على وشك حذف حساب العضو{' '}
                <strong className="text-slate-900 dark:text-white">{deleteTarget.name}</strong> (
                <span className="font-mono" dir="ltr">{deleteTarget.username}</span>) نهائياً وإبطال جلسته فوراً.
              </p>
              <p className="text-[11px] text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                الرسائل والإعلانات وسجلات التفعيل السابقة التي أنشأها هذا العضو ستبقى محفوظة في أرشيف المدرسة ولن تُحذف.
              </p>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs font-bold text-rose-900 cursor-pointer">
              <input
                type="checkbox"
                checked={deleteConfirmedCheck}
                onChange={(e) => setDeleteConfirmedCheck(e.target.checked)}
                className="rounded text-rose-600 focus:ring-rose-500"
              />
              <span>أؤكد رغبتي في الحذف النهائي لهذا الحساب الفرعي</span>
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmedCheck(false);
                }}
                className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={!deleteConfirmedCheck || submitting}
                onClick={handleConfirmDelete}
                className="flex-1 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'جارٍ الحذف...' : 'حذف الحساب نهائياً'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
