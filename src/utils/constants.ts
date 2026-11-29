export const BRAND = {
  name: 'مركب العناية للتعليم الخاص',
  shortName: 'العناية',
  frenchName: 'Complexe Privé El Enaya',
  city: 'سيدي بوزيد',
  tagline: 'حيث يكبر أبناؤكم بالحبّ والمعرفة',
  logo: '/brand/school-logo.png',
  colors: {
    night: '#1b1047',
    indigo: '#4c1d95',
    magenta: '#c026d3',
    sunset: '#f97316',
    sunrise: '#fbbf24',
    sky: '#38bdf8',
  },
};

export const ROLES = {
  ADMIN: 'admin',
  STAFF: 'staff',
  TEACHER: 'teacher',
  PARENT: 'parent',
  CASHIER: 'cashier',
  ACCOUNTANT: 'accountant',
} as const;

export const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير عام',
  staff: 'إداري مالي',
  cashier: 'قابض',
  accountant: 'محاسب',
  teacher: 'معلم / أستاذ',
  parent: 'ولي أمر',
};
