/**
 * قاعدة بيانات PWA المستقلة (PwaDatabase)
 * تخزين كامل في LocalStorage / Memory مع دعم التحديث الفوري،
 * صفر اعتماد على المنصة الأم (Laravel)، وتغذية كل الواجهات (إدارة، معلم، ولي).
 */

export interface PwaSection {
  id: number;
  name: string;
  level: string;
  academic_year: string;
  student_count?: number;
  capacity?: number;
}

export interface PwaTeacher {
  id: number;
  name: string;
  phone: string;
  subject: string;
  section_id: number;
  staff_type?: string;
  assigned_sections?: Array<{
    section_id: number;
    section_name?: string;
    subject?: string;
  }>;
}

export interface PwaStudent {
  id: number;
  name: string;
  student_code?: string;
  parent_id?: number;
  parent_name?: string;
  parent_phone?: string;
  section_id: number;
  academic_year: string;
  is_archived?: boolean;
}

export interface PwaResource {
  id: number;
  section_id: number;
  title: string;
  file_path?: string;
  file_name?: string;
  created_by: string;
  created_at: string;
}

export interface PwaExercise {
  id: number;
  section_id: number;
  teacher_id: number;
  title: string;
  subject?: string;
  description?: string;
  attachment?: string;
  due_date: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface PwaTransfer {
  id: number;
  student_id: number;
  student_name: string;
  from_section: number;
  from_section_name?: string;
  to_section: number;
  to_section_name?: string;
  created_by: string;
  created_at: string;
}

interface PwaDbData {
  sections: PwaSection[];
  teachers: PwaTeacher[];
  students: PwaStudent[];
  resources: PwaResource[];
  exercises: PwaExercise[];
  transfers: PwaTransfer[];
}

const STORAGE_KEY = 'providence_pwa_database_v3';
const ACTIVE_YEAR = '2026-2027';

// البيانات الابتدائية للمنظومة (Default Seeds)
const DEFAULT_SEEDS: PwaDbData = {
  sections: [
  {
    "id": 1,
    "name": "أ",
    "level": "السنة الأولى",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 2,
    "name": "ب",
    "level": "السنة الأولى",
    "academic_year": "2026-2027",
    "student_count": 16,
    "capacity": 30
  },
  {
    "id": 3,
    "name": "ج",
    "level": "السنة الأولى",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 4,
    "name": "د",
    "level": "السنة الأولى",
    "academic_year": "2026-2027",
    "student_count": 25,
    "capacity": 30
  },
  {
    "id": 5,
    "name": "هـ",
    "level": "السنة الأولى",
    "academic_year": "2026-2027",
    "student_count": 0,
    "capacity": 30
  },
  {
    "id": 6,
    "name": "أ",
    "level": "السنة الثانية",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 7,
    "name": "ب",
    "level": "السنة الثانية",
    "academic_year": "2026-2027",
    "student_count": 17,
    "capacity": 30
  },
  {
    "id": 8,
    "name": "ج",
    "level": "السنة الثانية",
    "academic_year": "2026-2027",
    "student_count": 17,
    "capacity": 30
  },
  {
    "id": 9,
    "name": "د",
    "level": "السنة الثانية",
    "academic_year": "2026-2027",
    "student_count": 20,
    "capacity": 30
  },
  {
    "id": 10,
    "name": "هـ",
    "level": "السنة الثانية",
    "academic_year": "2026-2027",
    "student_count": 15,
    "capacity": 30
  },
  {
    "id": 11,
    "name": "أ",
    "level": "السنة الثالثة",
    "academic_year": "2026-2027",
    "student_count": 25,
    "capacity": 30
  },
  {
    "id": 12,
    "name": "ب",
    "level": "السنة الثالثة",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 13,
    "name": "ج",
    "level": "السنة الثالثة",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 14,
    "name": "د",
    "level": "السنة الثالثة",
    "academic_year": "2026-2027",
    "student_count": 15,
    "capacity": 30
  },
  {
    "id": 15,
    "name": "هـ",
    "level": "السنة الثالثة",
    "academic_year": "2026-2027",
    "student_count": 17,
    "capacity": 30
  },
  {
    "id": 16,
    "name": "أ",
    "level": "السنة الرابعة",
    "academic_year": "2026-2027",
    "student_count": 27,
    "capacity": 30
  },
  {
    "id": 17,
    "name": "ب",
    "level": "السنة الرابعة",
    "academic_year": "2026-2027",
    "student_count": 18,
    "capacity": 30
  },
  {
    "id": 18,
    "name": "ج",
    "level": "السنة الرابعة",
    "academic_year": "2026-2027",
    "student_count": 18,
    "capacity": 30
  },
  {
    "id": 19,
    "name": "د",
    "level": "السنة الرابعة",
    "academic_year": "2026-2027",
    "student_count": 17,
    "capacity": 30
  },
  {
    "id": 20,
    "name": "هـ",
    "level": "السنة الرابعة",
    "academic_year": "2026-2027",
    "student_count": 21,
    "capacity": 30
  },
  {
    "id": 21,
    "name": "أ",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 25,
    "capacity": 30
  },
  {
    "id": 22,
    "name": "ب",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 22,
    "capacity": 30
  },
  {
    "id": 23,
    "name": "ج",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 22,
    "capacity": 30
  },
  {
    "id": 24,
    "name": "د",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 17,
    "capacity": 30
  },
  {
    "id": 25,
    "name": "هـ",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 22,
    "capacity": 30
  },
  {
    "id": 47,
    "name": "و",
    "level": "السنة الخامسة",
    "academic_year": "2026-2027",
    "student_count": 22,
    "capacity": 30
  },
  {
    "id": 26,
    "name": "أ",
    "level": "السنة السادسة",
    "academic_year": "2026-2027",
    "student_count": 24,
    "capacity": 30
  },
  {
    "id": 27,
    "name": "ب",
    "level": "السنة السادسة",
    "academic_year": "2026-2027",
    "student_count": 27,
    "capacity": 30
  },
  {
    "id": 28,
    "name": "ج",
    "level": "السنة السادسة",
    "academic_year": "2026-2027",
    "student_count": 16,
    "capacity": 30
  },
  {
    "id": 29,
    "name": "د",
    "level": "السنة السادسة",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 30,
    "name": "هـ",
    "level": "السنة السادسة",
    "academic_year": "2026-2027",
    "student_count": 23,
    "capacity": 30
  },
  {
    "id": 39,
    "name": "أميمة م",
    "level": "روضة",
    "academic_year": "2026-2027",
    "student_count": 0,
    "capacity": 30
  },
  {
    "id": 40,
    "name": "عفاف مح",
    "level": "روضة",
    "academic_year": "2026-2027",
    "student_count": 15,
    "capacity": 30
  },
  {
    "id": 42,
    "name": "الكتاكيت",
    "level": "تمهيدي",
    "academic_year": "2026-2027",
    "student_count": 19,
    "capacity": 30
  },
  {
    "id": 41,
    "name": "المرج",
    "level": "تمهيدي",
    "academic_year": "2026-2027",
    "student_count": 0,
    "capacity": 30
  },
  {
    "id": 43,
    "name": "نجاح",
    "level": "تمهيدي",
    "academic_year": "2026-2027",
    "student_count": 18,
    "capacity": 30
  },
  {
    "id": 46,
    "name": "أمل سنافر",
    "level": "تحضيري",
    "academic_year": "2026-2027",
    "student_count": 22,
    "capacity": 30
  },
  {
    "id": 44,
    "name": "العصافير",
    "level": "تحضيري",
    "academic_year": "2026-2027",
    "student_count": 20,
    "capacity": 30
  },
  {
    "id": 45,
    "name": "الفراشات",
    "level": "تحضيري",
    "academic_year": "2026-2027",
    "student_count": 20,
    "capacity": 30
  }
],
  teachers: [
  {
    "id": 80,
    "name": "أمينة حجلاوي",
    "phone": "00000000",
    "subject": "الفرنسية",
    "section_id": 25,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 45,
    "name": "احلام جابلي",
    "phone": "94889865",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 18,
    "name": "احلام زعفوري",
    "phone": "",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 1,
        "section_name": "أ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 1,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "الرياضيات"
      },
      {
        "section_id": 4,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 4,
        "section_name": "د",
        "subject": "الرياضيات"
      },
      {
        "section_id": 10,
        "section_name": "هـ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 10,
        "section_name": "هـ",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 29,
    "name": "الزايرة حمدوني",
    "phone": "97866676",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 36,
    "name": "الطيب زعفوري",
    "phone": "20170792",
    "subject": "اللغة الفرنسية",
    "section_id": 26,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "اللغة الفرنسية"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "اللغة الفرنسية"
      }
    ]
  },
  {
    "id": 47,
    "name": "الهادي حامدي",
    "phone": "98814151",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 28,
    "name": "ايمان تليلي",
    "phone": "24977104",
    "subject": "العربية",
    "section_id": 18,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 18,
        "section_name": "ج",
        "subject": "العربية"
      },
      {
        "section_id": 20,
        "section_name": "هـ",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 6,
    "name": "باسم عزري",
    "phone": "40211546",
    "subject": "الإعلامية",
    "section_id": 21,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "الإعلامية"
      },
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "الإعلامية"
      },
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "الإعلامية"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "الإعلامية"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "الإعلامية"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "الإعلامية"
      },
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "الإعلامية"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "الإعلامية"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "الإعلامية"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "الإعلامية"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "الإعلامية"
      }
    ]
  },
  {
    "id": 44,
    "name": "بثينة بوعلاقي",
    "phone": "58724099",
    "subject": "الفرنسية",
    "section_id": 16,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 16,
        "section_name": "أ",
        "subject": "الفرنسية"
      },
      {
        "section_id": 18,
        "section_name": "ج",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 33,
    "name": "توفيق براهمي",
    "phone": "99922956",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 27,
    "name": "جميلة صغروني",
    "phone": "52172013",
    "subject": "الفرنسية",
    "section_id": 11,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "الفرنسية"
      },
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "الفرنسية"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 83,
    "name": "حنين خليفي",
    "phone": "00000000",
    "subject": "الفرنسية",
    "section_id": 20,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 20,
        "section_name": "هـ",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 2,
    "name": "خالد الرابحي",
    "phone": "21717944",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "supervisor",
    "assigned_sections": []
  },
  {
    "id": 85,
    "name": "ربح بالشيخ عمار",
    "phone": "00000000",
    "subject": "الفرنسية",
    "section_id": 17,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 17,
        "section_name": "ب",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 48,
    "name": "رفيق حامدي",
    "phone": "29688513",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 17,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 17,
        "section_name": "ب",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 17,
        "section_name": "ب",
        "subject": "الرياضيات"
      },
      {
        "section_id": 19,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 19,
        "section_name": "د",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 54,
    "name": "رياض مرزوقي",
    "phone": "29341236",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 6,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 6,
        "section_name": "أ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 6,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 9,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 9,
        "section_name": "د",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 14,
    "name": "زهرة عزري",
    "phone": "52000333",
    "subject": "العربية",
    "section_id": 7,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 7,
        "section_name": "ب",
        "subject": "العربية"
      },
      {
        "section_id": 8,
        "section_name": "ج",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 15,
    "name": "زهيرة ساسي",
    "phone": "97222333",
    "subject": "العربية",
    "section_id": 11,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "العربية"
      },
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "العربية"
      },
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "العربية"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 50,
    "name": "زينة بوعزيزي",
    "phone": "99779040",
    "subject": "إيقاظ علمي",
    "section_id": 26,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "إيقاظ علمي"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "إيقاظ علمي"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "إيقاظ علمي"
      }
    ]
  },
  {
    "id": 38,
    "name": "سعيدة حرباوي",
    "phone": "97775569",
    "subject": "الإنجليزية",
    "section_id": 22,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "الإنجليزية"
      }
    ]
  },
  {
    "id": 24,
    "name": "سفيان بن جدو",
    "phone": "50786241",
    "subject": "الفرنسية",
    "section_id": 22,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "الفرنسية"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 87,
    "name": "سماح نائلي",
    "phone": "",
    "subject": "الفرنسية",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 1,
        "section_name": "أ",
        "subject": "الفرنسية"
      },
      {
        "section_id": 2,
        "section_name": "ب",
        "subject": "الفرنسية"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "الفرنسية"
      },
      {
        "section_id": 4,
        "section_name": "د",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 11,
    "name": "سميحة منصري",
    "phone": "50399426",
    "subject": "التربية الإسلامية",
    "section_id": 21,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "التربية الإسلامية"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "التربية الإسلامية"
      }
    ]
  },
  {
    "id": 26,
    "name": "سندس عثموني",
    "phone": "29179365",
    "subject": "العربية",
    "section_id": 17,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 17,
        "section_name": "ب",
        "subject": "العربية"
      },
      {
        "section_id": 19,
        "section_name": "د",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 10,
    "name": "سهام بلقاسمي",
    "phone": "40989927",
    "subject": "التعليم الأساسي",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": []
  },
  {
    "id": 76,
    "name": "سهام عزري",
    "phone": "50053854",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 3,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 84,
    "name": "سيف الدين ظاهري",
    "phone": "00000000",
    "subject": "الفرنسية",
    "section_id": 19,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 19,
        "section_name": "د",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 74,
    "name": "شذى بكاري",
    "phone": "23784718",
    "subject": "الإنجليزية، عام / كافة المواد",
    "section_id": 11,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 13,
        "section_name": "ج",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "الإنجليزية"
      },
      {
        "section_id": 16,
        "section_name": "أ",
        "subject": "عام / كافة المواد"
      },
      {
        "section_id": 17,
        "section_name": "ب",
        "subject": "عام / كافة المواد"
      },
      {
        "section_id": 18,
        "section_name": "ج",
        "subject": "عام / كافة المواد"
      },
      {
        "section_id": 19,
        "section_name": "د",
        "subject": "عام / كافة المواد"
      },
      {
        "section_id": 20,
        "section_name": "هـ",
        "subject": "عام / كافة المواد"
      }
    ]
  },
  {
    "id": 37,
    "name": "صابر المسعودي",
    "phone": "98680096",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 28,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "الرياضيات"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 21,
    "name": "صابرين زعفوري",
    "phone": "95666127",
    "subject": "التعليم الأساسي",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": []
  },
  {
    "id": 17,
    "name": "صفاء بكاري",
    "phone": "55000841",
    "subject": "اللغة الإنجليزية",
    "section_id": 21,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "اللغة الإنجليزية"
      },
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "اللغة الإنجليزية"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "اللغة الإنجليزية"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "اللغة الإنجليزية"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "اللغة الإنجليزية"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "اللغة الإنجليزية"
      }
    ]
  },
  {
    "id": 86,
    "name": "عائشة الرمضاني",
    "phone": "00000000",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 22,
    "name": "عادل قاسم",
    "phone": "97482484",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 23,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "الرياضيات"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 31,
    "name": "عاىشة منصري",
    "phone": "96803720",
    "subject": "العربية",
    "section_id": 21,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "العربية"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 25,
    "name": "عبد القادر زعفوري",
    "phone": "98903510",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 11,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 13,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 13,
        "section_name": "ج",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 35,
    "name": "عبد اللطيف غانمي",
    "phone": "",
    "subject": "اللغة الفرنسية",
    "section_id": 29,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "اللغة الفرنسية"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "اللغة الفرنسية"
      }
    ]
  },
  {
    "id": 55,
    "name": "عفاف كدوسي",
    "phone": "55044658",
    "subject": "التاريخ والجغرافيا",
    "section_id": 21,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "التاريخ والجغرافيا"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "التاريخ والجغرافيا"
      }
    ]
  },
  {
    "id": 53,
    "name": "علاء الدين حامدي",
    "phone": "55013237",
    "subject": "التربية البدنية",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 1,
        "section_name": "أ",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 2,
        "section_name": "ب",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 4,
        "section_name": "د",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 5,
        "section_name": "هـ",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 6,
        "section_name": "أ",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 7,
        "section_name": "ب",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 8,
        "section_name": "ج",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 9,
        "section_name": "د",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 10,
        "section_name": "هـ",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 11,
        "section_name": "أ",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 13,
        "section_name": "ج",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "التربية البدنية"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "التربية البدنية"
      }
    ]
  },
  {
    "id": 3,
    "name": "علي الرابحي",
    "phone": "22974822",
    "subject": "اللغة العربية",
    "section_id": 27,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 28,
        "section_name": "ج",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 29,
        "section_name": "د",
        "subject": "اللغة العربية"
      }
    ]
  },
  {
    "id": 46,
    "name": "فاتن حامدي",
    "phone": "50777691",
    "subject": "أستاذ مادة",
    "section_id": 1,
    "staff_type": "hourly_teacher",
    "assigned_sections": []
  },
  {
    "id": 4,
    "name": "قيس قدري",
    "phone": "96147989",
    "subject": "التعليم الأساسي",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": []
  },
  {
    "id": 41,
    "name": "كريمة غربي",
    "phone": "29072577",
    "subject": "الفرنسية",
    "section_id": 24,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 16,
    "name": "كمال حامدي",
    "phone": "97282500",
    "subject": "العربية",
    "section_id": 10,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 10,
        "section_name": "هـ",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 79,
    "name": "كمال رابحي",
    "phone": "00000000",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 24,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "الرياضيات"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 47,
        "section_name": "و",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 34,
    "name": "ماجدة عيساوي",
    "phone": "99312032",
    "subject": "العربية",
    "section_id": 23,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "العربية"
      },
      {
        "section_id": 24,
        "section_name": "د",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 49,
    "name": "محسن نصري",
    "phone": "98680231",
    "subject": "العربية",
    "section_id": 22,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "العربية"
      },
      {
        "section_id": 25,
        "section_name": "هـ",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 23,
    "name": "محمد علياني",
    "phone": "29192142",
    "subject": "الفرنسية",
    "section_id": 12,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "الفرنسية"
      },
      {
        "section_id": 13,
        "section_name": "ج",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 78,
    "name": "محمد الصالح مصباحي",
    "phone": "00000000",
    "subject": "الفرنسية",
    "section_id": 21,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 1,
    "name": "مصطفى عبدولي",
    "phone": "98921156",
    "subject": "الرياضيات",
    "section_id": 26,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "الرياضيات"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 20,
    "name": "منى حسيني",
    "phone": "99430383",
    "subject": "اللغة العربية",
    "section_id": 2,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 2,
        "section_name": "ب",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 4,
        "section_name": "د",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 9,
        "section_name": "د",
        "subject": "اللغة العربية"
      }
    ]
  },
  {
    "id": 39,
    "name": "منية برقوقي",
    "phone": "96802337",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 14,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 14,
        "section_name": "د",
        "subject": "الرياضيات"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 15,
        "section_name": "هـ",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 9,
    "name": "نادية كدوسي",
    "phone": "58031902",
    "subject": "اللغة العربية",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 1,
        "section_name": "أ",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 3,
        "section_name": "ج",
        "subject": "اللغة العربية"
      }
    ]
  },
  {
    "id": 51,
    "name": "نتيجة هلال",
    "phone": "26695901",
    "subject": "التعليم الأساسي",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": []
  },
  {
    "id": 32,
    "name": "نجاة عبادلية",
    "phone": "97804956",
    "subject": "العربية، الإيقاظ، الرياضيات",
    "section_id": 6,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 6,
        "section_name": "أ",
        "subject": "العربية"
      },
      {
        "section_id": 7,
        "section_name": "ب",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 7,
        "section_name": "ب",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 82,
    "name": "نجوى صالحي",
    "phone": "00000000",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 18,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 18,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 18,
        "section_name": "ج",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 40,
    "name": "هاجر حمدوني",
    "phone": "29273149",
    "subject": "الفرنسية، اللغة الفرنسية",
    "section_id": 23,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 23,
        "section_name": "ج",
        "subject": "الفرنسية"
      },
      {
        "section_id": 27,
        "section_name": "ب",
        "subject": "اللغة الفرنسية"
      }
    ]
  },
  {
    "id": 12,
    "name": "هاجر هاني",
    "phone": "96000888",
    "subject": "الفرنسية",
    "section_id": 6,
    "staff_type": "monthly_teacher",
    "assigned_sections": [
      {
        "section_id": 6,
        "section_name": "أ",
        "subject": "الفرنسية"
      },
      {
        "section_id": 7,
        "section_name": "ب",
        "subject": "الفرنسية"
      },
      {
        "section_id": 8,
        "section_name": "ج",
        "subject": "الفرنسية"
      },
      {
        "section_id": 9,
        "section_name": "د",
        "subject": "الفرنسية"
      },
      {
        "section_id": 10,
        "section_name": "هـ",
        "subject": "الفرنسية"
      }
    ]
  },
  {
    "id": 30,
    "name": "هشام قاسم",
    "phone": "52828668",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 16,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 16,
        "section_name": "أ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 16,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 20,
        "section_name": "هـ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 20,
        "section_name": "هـ",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 43,
    "name": "هنا يوسفي",
    "phone": "99393049",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 21,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 21,
        "section_name": "أ",
        "subject": "الرياضيات"
      },
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 22,
        "section_name": "ب",
        "subject": "الرياضيات"
      }
    ]
  },
  {
    "id": 52,
    "name": "هندة اللواتي",
    "phone": "54457029",
    "subject": "اللغة العربية",
    "section_id": 26,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 26,
        "section_name": "أ",
        "subject": "اللغة العربية"
      },
      {
        "section_id": 30,
        "section_name": "هـ",
        "subject": "اللغة العربية"
      }
    ]
  },
  {
    "id": 81,
    "name": "وداد خليفي",
    "phone": "00000000",
    "subject": "العربية",
    "section_id": 16,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 16,
        "section_name": "أ",
        "subject": "العربية"
      }
    ]
  },
  {
    "id": 77,
    "name": "ياسمين زعفوري",
    "phone": "00000000",
    "subject": "التعليم الأساسي",
    "section_id": 1,
    "staff_type": "monthly_teacher",
    "assigned_sections": []
  },
  {
    "id": 42,
    "name": "ياسمينة زينوبي",
    "phone": "98101748",
    "subject": "الإيقاظ، الرياضيات",
    "section_id": 8,
    "staff_type": "hourly_teacher",
    "assigned_sections": [
      {
        "section_id": 8,
        "section_name": "ج",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 8,
        "section_name": "ج",
        "subject": "الرياضيات"
      },
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "الإيقاظ"
      },
      {
        "section_id": 12,
        "section_name": "ب",
        "subject": "الرياضيات"
      }
    ]
  }
],
  students: [
  {
    "id": 1131,
    "name": "أحمد متهني",
    "student_code": "PRV-2026-MOVAIU",
    "parent_name": "علي متهني",
    "parent_phone": "55324030",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1564,
    "name": "أحمد الصغير",
    "student_code": "PRV-2026-00737",
    "parent_name": "محرز الصغير",
    "parent_phone": "24347605",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1132,
    "name": "أروى بالهادي",
    "student_code": "PRV-2026-YNBHJZ",
    "parent_name": "راغب بالهادي",
    "parent_phone": "26374525",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1150,
    "name": "أمان عزري",
    "student_code": "PRV-2026-IP8TR6",
    "parent_name": "فهمي عزري",
    "parent_phone": "24390639",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1290,
    "name": "إيثار عبدولي",
    "student_code": "PRV-2026-Z1G9JU",
    "parent_name": "عادل عبدولي",
    "parent_phone": "93794937",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1151,
    "name": "الاء حامدي",
    "student_code": "PRV-2026-MXNTOU",
    "parent_name": "عفيف حامدي",
    "parent_phone": "50239520",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1118,
    "name": "ايوب جوادي",
    "student_code": "PRV-2026-PJXUXI",
    "parent_name": "محمد ياسين جوادي",
    "parent_phone": "29146820",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1134,
    "name": "تيم الله تومي",
    "student_code": "PRV-2026-8AW4UU",
    "parent_name": "حسام تومي",
    "parent_phone": "50449558",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1129,
    "name": "رميساء بن بوقرة",
    "student_code": "PRV-2026-JMVMUD",
    "parent_name": "حنان زبنوبي",
    "parent_phone": "",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1155,
    "name": "رنا عبيدي",
    "student_code": "PRV-2026-4IXXCO",
    "parent_name": "وليد عبيدي",
    "parent_phone": "93426901",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1122,
    "name": "فارس عزعوزي",
    "student_code": "PRV-2026-TFQRRP",
    "parent_name": "عصام عزعوزي",
    "parent_phone": "29088402",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1623,
    "name": "ليان يوسفي",
    "student_code": "PRV-2026-0952",
    "parent_name": "ايمن يوسفي",
    "parent_phone": "97821174",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1088,
    "name": "محمد عمري",
    "student_code": "PRV-2026-7XUSOS",
    "parent_name": "معز عمري",
    "parent_phone": "22434218",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1128,
    "name": "محمد أيهم علوي",
    "student_code": "PRV-2026-ABX9ZR",
    "parent_name": "الصادق علوي",
    "parent_phone": "55725714",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1148,
    "name": "ميرال عمري",
    "student_code": "PRV-2026-KKVOIK",
    "parent_name": "بسام عمري",
    "parent_phone": "52992537",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1152,
    "name": "هارون أحمدي",
    "student_code": "PRV-2026-QGGIAV",
    "parent_name": "صابر أحمدي",
    "parent_phone": "52737174",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1143,
    "name": "يسر زعفوري",
    "student_code": "PRV-2026-EK9MAO",
    "parent_name": "شفيق زعفوري",
    "parent_phone": "97999632",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1141,
    "name": "يعقوب قدري",
    "student_code": "PRV-2026-V5QPGY",
    "parent_name": "اسماعيل فدري",
    "parent_phone": "97435714",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1149,
    "name": "يوسف عمري",
    "student_code": "PRV-2026-KVOJUT",
    "parent_name": "بسام عمري",
    "parent_phone": "52992537",
    "section_id": 1,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1090,
    "name": "أرسلان قدري",
    "student_code": "PRV-2026-IVLYCB",
    "parent_name": "عبد السلام قدري",
    "parent_phone": "55047063",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1532,
    "name": "إيلان حامدي",
    "student_code": "PRV-2026-00705",
    "parent_name": "حمزة حامدي",
    "parent_phone": "",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1652,
    "name": "ادريس شعيبي",
    "student_code": "PRV-2026-90LHDM",
    "parent_name": "مهدي",
    "parent_phone": "",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1139,
    "name": "ارسلان عافي",
    "student_code": "PRV-2026-KGKTMW",
    "parent_name": "عبدالباسط عافي",
    "parent_phone": "25947771",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1135,
    "name": "القاسم حاجي",
    "student_code": "PRV-2026-PQAXHL",
    "parent_name": "قيس حاجي",
    "parent_phone": "54208899",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1097,
    "name": "براء حجلاوي",
    "student_code": "PRV-2026-FMB2OH",
    "parent_name": "ماهر حجلاوي",
    "parent_phone": "98244574",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1147,
    "name": "تيم بريكي",
    "student_code": "PRV-2026-MBFDTZ",
    "parent_name": "نضال بريكي",
    "parent_phone": "98162938",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1100,
    "name": "جود براهمي",
    "student_code": "PRV-2026-WLZLRX",
    "parent_name": "محمد الصالح براهمي",
    "parent_phone": "98722268",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1106,
    "name": "جود جمني",
    "student_code": "PRV-2026-UXOW6M",
    "parent_name": "معز جمني",
    "parent_phone": "25324504",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1119,
    "name": "ريحان العيفي",
    "student_code": "PRV-2026-BWBTDS",
    "parent_name": "بلال العيفي",
    "parent_phone": "25000329",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1093,
    "name": "زكرياء نايلي",
    "student_code": "PRV-2026-H9YRAL",
    "parent_name": "حسين نايلي",
    "parent_phone": "97057581",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1094,
    "name": "شيماء علوي",
    "student_code": "PRV-2026-ZI15M9",
    "parent_name": "صابر علوي",
    "parent_phone": "21609815",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1127,
    "name": "لميس الجلاصي",
    "student_code": "PRV-2026-FA78RO",
    "parent_name": "أشرف الجلاصي",
    "parent_phone": "44612665",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1654,
    "name": "ميسان لافي",
    "student_code": "PRV-2026-M9Y4HE",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1101,
    "name": "نور اليقين بكاري",
    "student_code": "PRV-2026-ER8VDF",
    "parent_name": "توفيق بكاري",
    "parent_phone": "98606946",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1112,
    "name": "يزيد منافقي",
    "student_code": "PRV-2026-ZXOBFA",
    "parent_name": "ماجد منافقي",
    "parent_phone": "25088639",
    "section_id": 2,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1543,
    "name": "أيلان غربي",
    "student_code": "PRV-2026-00716",
    "parent_name": "الهاشمي غربي",
    "parent_phone": "52750686",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1099,
    "name": "بدر اولاد بوعزيز",
    "student_code": "PRV-2026-MVPBKN",
    "parent_name": "جميل اولاد بوعزيز",
    "parent_phone": "21007102",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1616,
    "name": "برهان الطويل",
    "student_code": "PRV-2026-0945",
    "parent_name": "عبد الستار الطويل",
    "parent_phone": "98641935",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1565,
    "name": "ريماس قدري",
    "student_code": "PRV-2026-00738",
    "parent_name": "الهادي قدري",
    "parent_phone": "97444969",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1111,
    "name": "زكرياء صالح",
    "student_code": "PRV-2026-MLSW6S",
    "parent_name": "عباس صالح",
    "parent_phone": "20304565",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1117,
    "name": "عزيز تليلي",
    "student_code": "PRV-2026-N2C7GU",
    "parent_name": "بلال تليلي",
    "parent_phone": "29939917",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1637,
    "name": "لؤي الصغير",
    "student_code": "PRV-2026-5DOQHZ",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1087,
    "name": "ليان نصيبي",
    "student_code": "PRV-2026-2RL9VQ",
    "parent_name": "منبير نصيبي",
    "parent_phone": "27003251",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1104,
    "name": "ليليا بكاري",
    "student_code": "PRV-2026-HXWKYM",
    "parent_name": "وسيم بكاري",
    "parent_phone": "29417808",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1096,
    "name": "مالك حامدي",
    "student_code": "PRV-2026-8BLVYZ",
    "parent_name": "معز حامدي",
    "parent_phone": "55371589",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1089,
    "name": "محمد ياسين بوعزيزي",
    "student_code": "PRV-2026-YJO7XR",
    "parent_name": "سامي بوعزيزي",
    "parent_phone": "93739144",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1103,
    "name": "محمد يازيد احمدي",
    "student_code": "PRV-2026-GMG0IV",
    "parent_name": "ناعم احمدي",
    "parent_phone": "53613447",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1108,
    "name": "محمد رسيم غربي",
    "student_code": "PRV-2026-S8R3U9",
    "parent_name": "سالم غربي",
    "parent_phone": "22378355",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1110,
    "name": "محمد بيرم عبد المؤمن",
    "student_code": "PRV-2026-JRXLBL",
    "parent_name": "خالد",
    "parent_phone": "56044531",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1123,
    "name": "محمد الياس شابي",
    "student_code": "PRV-2026-DQL6KX",
    "parent_name": "محمد البشير شابي",
    "parent_phone": "97093393",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1615,
    "name": "مريم الرويسي",
    "student_code": "PRV-2026-0944",
    "parent_name": "زياد الرويسي",
    "parent_phone": "22455074",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1157,
    "name": "معاذ حمدوني",
    "student_code": "PRV-2026-PRFAQB",
    "parent_name": "ثامر حمدوني",
    "parent_phone": "97413320",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1102,
    "name": "يحيى قدري",
    "student_code": "PRV-2026-PCS9QK",
    "parent_name": "رابح قدري",
    "parent_phone": "90459822",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1125,
    "name": "يوسف نصري",
    "student_code": "PRV-2026-Y2FBOY",
    "parent_name": "فيصل نصري",
    "parent_phone": "98981829",
    "section_id": 3,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1146,
    "name": "آسر بوزيدي",
    "student_code": "PRV-2026-4V2OET",
    "parent_name": "بب",
    "parent_phone": "97804916",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1124,
    "name": "أرسلان بوساحة",
    "student_code": "PRV-2026-TELA3Q",
    "parent_name": "سهام عافي",
    "parent_phone": "28095107",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1126,
    "name": "أسيل السعيدي",
    "student_code": "PRV-2026-WHQ3H5",
    "parent_name": "وائل السعيدي",
    "parent_phone": "41229922",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1109,
    "name": "ألاء حجلاوي",
    "student_code": "PRV-2026-WFCNZP",
    "parent_name": "هيشام حجلاوي",
    "parent_phone": "97340246",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1145,
    "name": "اسيل بوعزيزي",
    "student_code": "PRV-2026-PXMYYE",
    "parent_name": "ابراهيم بوعزيزي",
    "parent_phone": "26176646",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1098,
    "name": "تسنيم علوي",
    "student_code": "PRV-2026-7AJJMC",
    "parent_name": "رشيد علوي",
    "parent_phone": "99800351",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1133,
    "name": "تيم حمدوني",
    "student_code": "PRV-2026-JCBADX",
    "parent_name": "شريف حمدوني",
    "parent_phone": "22201334",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1107,
    "name": "جاد برقوقي",
    "student_code": "PRV-2026-R7H5HO",
    "parent_name": "محمد صابر برقوقي",
    "parent_phone": "50919173",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1092,
    "name": "جوليا جلالي",
    "student_code": "PRV-2026-ANBXJC",
    "parent_name": "محمد بن محمد",
    "parent_phone": "54454648",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1534,
    "name": "روان الصيد",
    "student_code": "PRV-2026-00707",
    "parent_name": "نزار الصيد",
    "parent_phone": "55096304",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1154,
    "name": "ريحان بدري",
    "student_code": "PRV-2026-BWZSWB",
    "parent_name": "بب",
    "parent_phone": "",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1121,
    "name": "صوفيا عجمي",
    "student_code": "PRV-2026-HVAYZG",
    "parent_name": "ياسين عجمي",
    "parent_phone": "93130111",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1140,
    "name": "لينا يوسفي",
    "student_code": "PRV-2026-FGGT0Y",
    "parent_name": "علي يوسفي",
    "parent_phone": "27215494",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1095,
    "name": "محمد أمين تليجاني",
    "student_code": "PRV-2026-K8WJ8H",
    "parent_name": "فيصل تليجاني",
    "parent_phone": "21517216",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1120,
    "name": "محمد أدم عثموني",
    "student_code": "PRV-2026-ZKHDVT",
    "parent_name": "صابر عثموني",
    "parent_phone": "23272006",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1130,
    "name": "محمد هادي صغروني",
    "student_code": "PRV-2026-64U5BM",
    "parent_name": "عبد الحفيظ صغروني",
    "parent_phone": "97352171",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1142,
    "name": "محمد ياسين حامدي",
    "student_code": "PRV-2026-JW1XR9",
    "parent_name": "يوسف حامدي",
    "parent_phone": "96185672",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1536,
    "name": "مريم عمري",
    "student_code": "PRV-2026-00709",
    "parent_name": "أكرم عمري",
    "parent_phone": "40014866",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1105,
    "name": "ميرال الزايري",
    "student_code": "PRV-2026-XUXNZU",
    "parent_name": "محمد الطيب الزايري",
    "parent_phone": "97462654",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1136,
    "name": "ميسان بوزيدي",
    "student_code": "PRV-2026-F7XFST",
    "parent_name": "حسام بن محمد ناجي",
    "parent_phone": "20883946",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1153,
    "name": "هارون جابلي",
    "student_code": "PRV-2026-7FMMOJ",
    "parent_name": "عبد القادر جابلي",
    "parent_phone": "29612939",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1672,
    "name": "يزيد قدري",
    "student_code": "PRV-2026-M32W7U",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1144,
    "name": "يوسف سمعلي",
    "student_code": "PRV-2026-PXWMIP",
    "parent_name": "مصطفى سمعلي",
    "parent_phone": "94916006",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1156,
    "name": "يوسف خضراوي",
    "student_code": "PRV-2026-3DPASM",
    "parent_name": "فتحي خضراوي",
    "parent_phone": "52401817",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1541,
    "name": "يوسف حسيني",
    "student_code": "PRV-2026-00714",
    "parent_name": "ابراهيم حسيني",
    "parent_phone": "29890796",
    "section_id": 4,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 592,
    "name": "آدم عبدولي",
    "student_code": "PRV-2026-0068",
    "parent_name": "علي عبدولي",
    "parent_phone": "29891701",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 568,
    "name": "الياس حمدوني",
    "student_code": "PRV-2026-0015",
    "parent_name": "فتحي حمدوني",
    "parent_phone": "97091530",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 558,
    "name": "امنة قدري",
    "student_code": "PRV-2026-0005",
    "parent_name": "اسماعيل قدري",
    "parent_phone": "95654455",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 634,
    "name": "امير حاجببي",
    "student_code": "PRV-2026-0122",
    "parent_name": "جيلاني حاجبي",
    "parent_phone": "98417347",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 560,
    "name": "اياد رابحي",
    "student_code": "PRV-2026-0007",
    "parent_name": "عادل رابحي",
    "parent_phone": "24406023",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 563,
    "name": "اياد أولاد أحمد",
    "student_code": "PRV-2026-0010",
    "parent_name": "فوزي",
    "parent_phone": "29131894",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 559,
    "name": "اية اولاد احمد بن علي",
    "student_code": "PRV-2026-0006",
    "parent_name": "محمد كمال",
    "parent_phone": "99027390",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 571,
    "name": "بيان منافقي",
    "student_code": "PRV-2026-0018",
    "parent_name": "رضا منافقي",
    "parent_phone": "98591481",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 570,
    "name": "تقي جلالي",
    "student_code": "PRV-2026-0017",
    "parent_name": "نزار جلالي",
    "parent_phone": "96706546",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 569,
    "name": "توجان عمري",
    "student_code": "PRV-2026-0016",
    "parent_name": "نبيل عمري",
    "parent_phone": "99884671",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1629,
    "name": "جود رابحي",
    "student_code": "PRV-2026-0957",
    "parent_name": "هيثم رابحي",
    "parent_phone": "92416472",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1291,
    "name": "حنين زعفوري",
    "student_code": "PRV-2026-28ZCID",
    "parent_name": "عبد الحميد",
    "parent_phone": "97420389",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 564,
    "name": "خالد الطاوني",
    "student_code": "PRV-2026-0011",
    "parent_name": "أنور الطاوني",
    "parent_phone": "98545883",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 641,
    "name": "رسلان منصوري",
    "student_code": "PRV-2026-0129",
    "parent_name": "ماهر منصوري",
    "parent_phone": "24109241",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 565,
    "name": "ريحان غربي",
    "student_code": "PRV-2026-0012",
    "parent_name": "فؤاد غربي",
    "parent_phone": "",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1655,
    "name": "غسان حامدي",
    "student_code": "PRV-2026-H5055V",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 562,
    "name": "ماجد غابري",
    "student_code": "PRV-2026-0009",
    "parent_name": "شوقي غابري",
    "parent_phone": "20969173",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1161,
    "name": "محمد طه علوي",
    "student_code": "PRV-2026-WFZEXD",
    "parent_name": "رشيد علوي",
    "parent_phone": "99800351",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 624,
    "name": "محمد ضياء هاني",
    "student_code": "PRV-2026-0112",
    "parent_name": "أحمد هاني",
    "parent_phone": "29417169",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 561,
    "name": "ميار قدري",
    "student_code": "PRV-2026-0008",
    "parent_name": "عادل قدري",
    "parent_phone": "27187007",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1158,
    "name": "يوسف حجلاوي",
    "student_code": "PRV-2026-BA9VJQ",
    "parent_name": "مراد حجلاوي",
    "parent_phone": "29147422",
    "section_id": 6,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 585,
    "name": "أمان سليمي",
    "student_code": "PRV-2026-0061",
    "parent_name": "عبد المنعم سليمي",
    "parent_phone": "95649634",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1162,
    "name": "احمد زعفوري",
    "student_code": "PRV-2026-PQFNDZ",
    "parent_name": "عبد الملك زعفوري",
    "parent_phone": "29345508",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 572,
    "name": "الياس عجمي",
    "student_code": "PRV-2026-0048",
    "parent_name": "عبد القادر عجمي",
    "parent_phone": "98927002",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 574,
    "name": "تسنيم مصباحي",
    "student_code": "PRV-2026-0050",
    "parent_name": "الحبيب مصباحي",
    "parent_phone": "97559067",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 587,
    "name": "جابر قراوي",
    "student_code": "PRV-2026-0063",
    "parent_name": "ياسين قراوي",
    "parent_phone": "22088720",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 584,
    "name": "جنى نصيبي",
    "student_code": "PRV-2026-0060",
    "parent_name": "سامي نصيبي",
    "parent_phone": "96156150",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 588,
    "name": "جود نصيري",
    "student_code": "PRV-2026-0064",
    "parent_name": "مروان نصيري",
    "parent_phone": "54561314",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 586,
    "name": "جوري قراوي",
    "student_code": "PRV-2026-0062",
    "parent_name": "ياسين قراوي",
    "parent_phone": "22088720",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 579,
    "name": "حلا عافي",
    "student_code": "PRV-2026-0055",
    "parent_name": "مرتضى عافي",
    "parent_phone": "98368203",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 636,
    "name": "دعاء عثموني",
    "student_code": "PRV-2026-0124",
    "parent_name": "محسن عثموني",
    "parent_phone": "97137708",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 589,
    "name": "رفاء عثموني",
    "student_code": "PRV-2026-0065",
    "parent_name": "صابر عثموني",
    "parent_phone": "23272006",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 577,
    "name": "ركان عزري",
    "student_code": "PRV-2026-0053",
    "parent_name": "طاهر عزري",
    "parent_phone": "92879459",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 594,
    "name": "ريمان عبدولي",
    "student_code": "PRV-2026-0070",
    "parent_name": "وليد عبدولي",
    "parent_phone": "98450911",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 614,
    "name": "طلال هلال",
    "student_code": "PRV-2026-0090",
    "parent_name": "وحيد هلال",
    "parent_phone": "96263405",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 648,
    "name": "طه بدري",
    "student_code": "PRV-2026-0136",
    "parent_name": "زيدون بدري",
    "parent_phone": "22759514",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 575,
    "name": "غالي بوعزيزي",
    "student_code": "PRV-2026-0051",
    "parent_name": "عادل بوعزيزي",
    "parent_phone": "27080984",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 593,
    "name": "فرح نصيبي",
    "student_code": "PRV-2026-0069",
    "parent_name": "رمزي نصيبي",
    "parent_phone": "54998005",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 583,
    "name": "قدس براهمي",
    "student_code": "PRV-2026-0059",
    "parent_name": "مراد براهمي",
    "parent_phone": "22313522",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 582,
    "name": "لارا فرجاني",
    "student_code": "PRV-2026-0058",
    "parent_name": "فيصل فرجاني",
    "parent_phone": "55554522",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 573,
    "name": "لجين عواني",
    "student_code": "PRV-2026-0049",
    "parent_name": "خالد عواني",
    "parent_phone": "98206573",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 580,
    "name": "محمد عزيز براهمي",
    "student_code": "PRV-2026-0056",
    "parent_name": "محمد براهمي",
    "parent_phone": "99218548",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 590,
    "name": "مريم ابراهمي",
    "student_code": "PRV-2026-0066",
    "parent_name": "عبد القادر ابراهمي",
    "parent_phone": "29711056",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 576,
    "name": "هارون عزري",
    "student_code": "PRV-2026-0052",
    "parent_name": "رياض عزري",
    "parent_phone": "98313851",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 640,
    "name": "هارون كداشي",
    "student_code": "PRV-2026-0128",
    "parent_name": "مجد بن عبدالحميد",
    "parent_phone": "26075745",
    "section_id": 7,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 595,
    "name": "آدم الساهل",
    "student_code": "PRV-2026-0071",
    "parent_name": "غضباني الساهل",
    "parent_phone": "97790923",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 608,
    "name": "أحمد عفيف حامدي",
    "student_code": "PRV-2026-0084",
    "parent_name": "عفيف حامدي",
    "parent_phone": "98913466",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 603,
    "name": "أنس حمدوني",
    "student_code": "PRV-2026-0079",
    "parent_name": "معز حمدوني",
    "parent_phone": "97788930",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 600,
    "name": "أيان جلالي",
    "student_code": "PRV-2026-0076",
    "parent_name": "معز جلالي",
    "parent_phone": "97108804",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 598,
    "name": "جود عمري",
    "student_code": "PRV-2026-0074",
    "parent_name": "سفيان عمري",
    "parent_phone": "24005852",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 596,
    "name": "جوري طاهري",
    "student_code": "PRV-2026-0072",
    "parent_name": "محمد طاهري",
    "parent_phone": "96682648",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 612,
    "name": "جوليا بكاري",
    "student_code": "PRV-2026-0088",
    "parent_name": "وسيم بكاري",
    "parent_phone": "29417808",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 615,
    "name": "زكرياء جلالي",
    "student_code": "PRV-2026-0091",
    "parent_name": "جلالي رياض",
    "parent_phone": "97739902",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1159,
    "name": "سليمة غربي",
    "student_code": "PRV-2026-9KXEHH",
    "parent_name": "سحر غربي",
    "parent_phone": "24468474",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 607,
    "name": "طلال خصخوصي",
    "student_code": "PRV-2026-0083",
    "parent_name": "رضا خصخوصي",
    "parent_phone": "98385615",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 605,
    "name": "ليان منصوري",
    "student_code": "PRV-2026-0081",
    "parent_name": "بلال منصوري",
    "parent_phone": "97867469",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 599,
    "name": "لينة الطيب",
    "student_code": "PRV-2026-0075",
    "parent_name": "العروسي",
    "parent_phone": "97018746",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 609,
    "name": "محمد براء عمري",
    "student_code": "PRV-2026-0085",
    "parent_name": "وليد عمري",
    "parent_phone": "21843837",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 597,
    "name": "معاذ حمدي",
    "student_code": "PRV-2026-0073",
    "parent_name": "قيس حمدي",
    "parent_phone": "55213353",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 610,
    "name": "ملاك حجلاوي",
    "student_code": "PRV-2026-0086",
    "parent_name": "بسام",
    "parent_phone": "97474529",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 601,
    "name": "ياسمين بوعزيزي",
    "student_code": "PRV-2026-0077",
    "parent_name": "ياسين",
    "parent_phone": "98323695",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 604,
    "name": "يحيى غربي",
    "student_code": "PRV-2026-0080",
    "parent_name": "سارة حسيني",
    "parent_phone": "55849866",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 611,
    "name": "يحيى أولاد احمد",
    "student_code": "PRV-2026-0087",
    "parent_name": "حمزة أولاد احمد",
    "parent_phone": "56698517",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 602,
    "name": "يوسف عاشوري",
    "student_code": "PRV-2026-0078",
    "parent_name": "مراد عاشوري",
    "parent_phone": "29325670",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 613,
    "name": "يوسف محمد نصري",
    "student_code": "PRV-2026-0089",
    "parent_name": "محمد نصري",
    "parent_phone": "",
    "section_id": 8,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 635,
    "name": "آدم خضراوي",
    "student_code": "PRV-2026-0123",
    "parent_name": "فتحي خضراوي",
    "parent_phone": "97693034",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 637,
    "name": "آية ثلجاوي",
    "student_code": "PRV-2026-0125",
    "parent_name": "رياض ثلجاوي",
    "parent_phone": "",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 731,
    "name": "أحمد الدائم",
    "student_code": "PRV-2026-0219",
    "parent_name": "أنيس الدائم",
    "parent_phone": "52061312",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 620,
    "name": "أسوة عبد اللاوي",
    "student_code": "PRV-2026-0108",
    "parent_name": "هشام عبد اللاوي",
    "parent_phone": "97788651",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 622,
    "name": "أنس عمامي",
    "student_code": "PRV-2026-0110",
    "parent_name": "جهاد عمامي",
    "parent_phone": "44227867",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 628,
    "name": "الين شعيبي",
    "student_code": "PRV-2026-0116",
    "parent_name": "عبدالسلام",
    "parent_phone": "97958832",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 633,
    "name": "براءة صعدولي",
    "student_code": "PRV-2026-0121",
    "parent_name": "نزار صعدولي",
    "parent_phone": "29546181",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 638,
    "name": "بشرى صماري",
    "student_code": "PRV-2026-0126",
    "parent_name": "سعد صماري",
    "parent_phone": "23092103",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 632,
    "name": "بيان غربي",
    "student_code": "PRV-2026-0120",
    "parent_name": "رفيق غربي",
    "parent_phone": "21190960",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 619,
    "name": "جنان خليفي",
    "student_code": "PRV-2026-0107",
    "parent_name": "وسيم",
    "parent_phone": "50876424",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 618,
    "name": "جود أولاد يوسف",
    "student_code": "PRV-2026-0106",
    "parent_name": "عدلاني أولاد يوسف",
    "parent_phone": "98680136",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 616,
    "name": "خليل رابحي",
    "student_code": "PRV-2026-0104",
    "parent_name": "صلاح رابحي",
    "parent_phone": "24875182",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 625,
    "name": "ديانا قرجة",
    "student_code": "PRV-2026-0113",
    "parent_name": "يسري قرجة",
    "parent_phone": "98100260",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 606,
    "name": "زكرياء بياوي",
    "student_code": "PRV-2026-0082",
    "parent_name": "محمد علي بياوي",
    "parent_phone": "23860837",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 621,
    "name": "زكرياء بالحاج علي",
    "student_code": "PRV-2026-0109",
    "parent_name": "فارس بالحاج علي",
    "parent_phone": "22392646",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 623,
    "name": "سجود بكوري",
    "student_code": "PRV-2026-0111",
    "parent_name": "سلاف قدري",
    "parent_phone": "97567908",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 630,
    "name": "سلمى نصري",
    "student_code": "PRV-2026-0118",
    "parent_name": "فيصل نصري",
    "parent_phone": "97639280",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 627,
    "name": "مريم زعفوري",
    "student_code": "PRV-2026-0115",
    "parent_name": "حاتم زعفوري",
    "parent_phone": "28737650",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 617,
    "name": "ميرال العيفي",
    "student_code": "PRV-2026-0105",
    "parent_name": "بلال العيفي",
    "parent_phone": "22850240",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 626,
    "name": "هارون حسيني",
    "student_code": "PRV-2026-0114",
    "parent_name": "وليد حسيني",
    "parent_phone": "56960913",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 631,
    "name": "هارون منصري",
    "student_code": "PRV-2026-0119",
    "parent_name": "محمد منصري",
    "parent_phone": "97787501",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 639,
    "name": "يحيى مدلل",
    "student_code": "PRV-2026-0127",
    "parent_name": "فوزي مدلل",
    "parent_phone": "93011320",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 591,
    "name": "يمنى هاني",
    "student_code": "PRV-2026-0067",
    "parent_name": "رياض هاني",
    "parent_phone": "58381895",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 629,
    "name": "يوسف نور الدين قمودي",
    "student_code": "PRV-2026-0117",
    "parent_name": "نور الدين قمودي",
    "parent_phone": "98982399",
    "section_id": 9,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 653,
    "name": "آدم ذهبي",
    "student_code": "PRV-2026-0141",
    "parent_name": "ضو ذهبي",
    "parent_phone": "97587584",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 656,
    "name": "آدم شعيبي",
    "student_code": "PRV-2026-0144",
    "parent_name": "يوسف شعيبي",
    "parent_phone": "96646106",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 578,
    "name": "أحمد ياسين أولاد العيفه",
    "student_code": "PRV-2026-0054",
    "parent_name": "سمير اولاد العيفه",
    "parent_phone": "23625215",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 567,
    "name": "ألين حجلاوي",
    "student_code": "PRV-2026-0014",
    "parent_name": "زياد حجلاوي",
    "parent_phone": "50247050",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 655,
    "name": "إيلاف نصيبي",
    "student_code": "PRV-2026-0143",
    "parent_name": "عصام نصيبي",
    "parent_phone": "50900264",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1674,
    "name": "بلال نصيبي",
    "student_code": "PRV-2026-CF1DUM",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 651,
    "name": "بيان محمودي",
    "student_code": "PRV-2026-0139",
    "parent_name": "بلال محمودي",
    "parent_phone": "58868264",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 649,
    "name": "تسنيم حسيني",
    "student_code": "PRV-2026-0137",
    "parent_name": "واصل حسيني",
    "parent_phone": "99922509",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 642,
    "name": "جنان فريجي",
    "student_code": "PRV-2026-0130",
    "parent_name": "وسام فريجي",
    "parent_phone": "29343069",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 644,
    "name": "زينب ضاوي",
    "student_code": "PRV-2026-0132",
    "parent_name": "صابر ضاوي",
    "parent_phone": "93662027",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 647,
    "name": "سجود البيولي",
    "student_code": "PRV-2026-0135",
    "parent_name": "وليد البيولي",
    "parent_phone": "27094595",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1292,
    "name": "سجود بيولي",
    "student_code": "PRV-2026-UQUJ0N",
    "parent_name": "بب",
    "parent_phone": "25361499",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 566,
    "name": "سيرين حجلاوي",
    "student_code": "PRV-2026-0013",
    "parent_name": "زياد حجلاوي",
    "parent_phone": "50247050",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 646,
    "name": "لجين سويسي",
    "student_code": "PRV-2026-0134",
    "parent_name": "ولي أمر",
    "parent_phone": "92187499",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1160,
    "name": "مجد بوعلاقي",
    "student_code": "PRV-2026-CPNYJU",
    "parent_name": "أنور بوعلاقي",
    "parent_phone": "40037727",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 643,
    "name": "محمد يزن عافي",
    "student_code": "PRV-2026-0131",
    "parent_name": "صابر عافي",
    "parent_phone": "95825440",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 645,
    "name": "مريم حامدي",
    "student_code": "PRV-2026-0133",
    "parent_name": "مروان حامدي",
    "parent_phone": "23268231",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 654,
    "name": "يازيد غربي",
    "student_code": "PRV-2026-0142",
    "parent_name": "محمد غربي",
    "parent_phone": "20320464",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 581,
    "name": "يحيى عافي",
    "student_code": "PRV-2026-0057",
    "parent_name": "محمد عافي",
    "parent_phone": "22008047",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 652,
    "name": "يزن سامي نصري",
    "student_code": "PRV-2026-0140",
    "parent_name": "سامي نصري",
    "parent_phone": "96264603",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 650,
    "name": "يوسف نور الدين حمدوني",
    "student_code": "PRV-2026-0138",
    "parent_name": "نور الدين حمدوني",
    "parent_phone": "23030962",
    "section_id": 10,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 674,
    "name": "أحمد ياسين حناشي",
    "student_code": "PRV-2026-0162",
    "parent_name": "فتحي",
    "parent_phone": "95050028",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 667,
    "name": "أيسم عثموني",
    "student_code": "PRV-2026-0155",
    "parent_name": "نجيب عثموني",
    "parent_phone": "22390298",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1645,
    "name": "اسراء جلالي",
    "student_code": "PRV-2026-FZTUW8",
    "parent_name": "صالح",
    "parent_phone": "58724099",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 660,
    "name": "انيس قراوي",
    "student_code": "PRV-2026-0148",
    "parent_name": "قيس قراوي",
    "parent_phone": "58301065",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 661,
    "name": "اياس نصيري",
    "student_code": "PRV-2026-0149",
    "parent_name": "بسام نصيري",
    "parent_phone": "25766890",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 678,
    "name": "بيرم قدري",
    "student_code": "PRV-2026-0166",
    "parent_name": "عبيدي قدري",
    "parent_phone": "98096926",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 658,
    "name": "تيم اولاد احمد بن علي",
    "student_code": "PRV-2026-0146",
    "parent_name": "محمد كمال",
    "parent_phone": "99027390",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 722,
    "name": "جود عبدولي",
    "student_code": "PRV-2026-0210",
    "parent_name": "حافظ عبدولي",
    "parent_phone": "54773192",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 673,
    "name": "رافت بوضياف",
    "student_code": "PRV-2026-0161",
    "parent_name": "لطفي بوضياف",
    "parent_phone": "54157140",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 679,
    "name": "رسيل عراكي",
    "student_code": "PRV-2026-0167",
    "parent_name": "كمال عراكي",
    "parent_phone": "22060134",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 664,
    "name": "ريناد قراوي",
    "student_code": "PRV-2026-0152",
    "parent_name": "الياس قراوي",
    "parent_phone": "97870278",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 676,
    "name": "زيد هاني",
    "student_code": "PRV-2026-0164",
    "parent_name": "ولي أمر",
    "parent_phone": "28300053",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 662,
    "name": "ساجد سليماني",
    "student_code": "PRV-2026-0150",
    "parent_name": "محمد الهادي سليماني",
    "parent_phone": "58364950",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 684,
    "name": "شفاء بكاري",
    "student_code": "PRV-2026-0172",
    "parent_name": "معز بكاري",
    "parent_phone": "98814291",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 665,
    "name": "عائشة بياوي",
    "student_code": "PRV-2026-0153",
    "parent_name": "حافظ بياوي",
    "parent_phone": "98926244",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 669,
    "name": "عهد قمودي",
    "student_code": "PRV-2026-0157",
    "parent_name": "عاطف قمودي",
    "parent_phone": "50469731",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 675,
    "name": "فاروق جلالي",
    "student_code": "PRV-2026-0163",
    "parent_name": "الأزهاري جلالي",
    "parent_phone": "98228214",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 659,
    "name": "فرات دزيري",
    "student_code": "PRV-2026-0147",
    "parent_name": "فاتن صعدولي",
    "parent_phone": "92003260",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 670,
    "name": "فريال قدري",
    "student_code": "PRV-2026-0158",
    "parent_name": "فتحي",
    "parent_phone": "96989744",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 663,
    "name": "قدس قدري",
    "student_code": "PRV-2026-0151",
    "parent_name": "مراد",
    "parent_phone": "58437164",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 668,
    "name": "لينة نصري",
    "student_code": "PRV-2026-0156",
    "parent_name": "فيصل نصري",
    "parent_phone": "98981829",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 672,
    "name": "محمد أشرف خلف",
    "student_code": "PRV-2026-0160",
    "parent_name": "ولي أمر",
    "parent_phone": "97786439",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 657,
    "name": "محمد أمين حامدي",
    "student_code": "PRV-2026-0145",
    "parent_name": "هيثم بن خليفة",
    "parent_phone": "55371009",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 666,
    "name": "محمد رسلان بياوي",
    "student_code": "PRV-2026-0154",
    "parent_name": "هشام بياوي",
    "parent_phone": "98436109",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 725,
    "name": "محمد مهدي حجلاوي",
    "student_code": "PRV-2026-0213",
    "parent_name": "محمد حجلاوي",
    "parent_phone": "97037072",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1164,
    "name": "ميار عامري",
    "student_code": "PRV-2026-1F4G2O",
    "parent_name": "عصام عامري",
    "parent_phone": "97866422",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 677,
    "name": "نور الشايب",
    "student_code": "PRV-2026-0165",
    "parent_name": "منور الشايب",
    "parent_phone": "93948910",
    "section_id": 11,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 682,
    "name": "أبي جوادي",
    "student_code": "PRV-2026-0170",
    "parent_name": "فوزي جوادي",
    "parent_phone": "99060506",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 683,
    "name": "أنسام عمري",
    "student_code": "PRV-2026-0171",
    "parent_name": "معز عمري",
    "parent_phone": "22434218",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 747,
    "name": "إخلاص مبروكي",
    "student_code": "PRV-2026-0235",
    "parent_name": "سهام بوزيدي",
    "parent_phone": "21868089",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 687,
    "name": "ابي غربي",
    "student_code": "PRV-2026-0175",
    "parent_name": "رفيق غربي",
    "parent_phone": "21190960",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 680,
    "name": "الين نصيبي",
    "student_code": "PRV-2026-0168",
    "parent_name": "منير نصيبي",
    "parent_phone": "27003251",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1295,
    "name": "اويس شلباوي",
    "student_code": "PRV-2026-V10TYC",
    "parent_name": "نزار شلباوي",
    "parent_phone": "24539613",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 681,
    "name": "اياد العبيدي",
    "student_code": "PRV-2026-0169",
    "parent_name": "وليد العبيدي",
    "parent_phone": "93426901",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1658,
    "name": "بيرم عافي",
    "student_code": "PRV-2026-6MSCSC",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 696,
    "name": "بيسان هاني",
    "student_code": "PRV-2026-0184",
    "parent_name": "حاتم هاني",
    "parent_phone": "55823413",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 671,
    "name": "جمال الدين عبدولي",
    "student_code": "PRV-2026-0159",
    "parent_name": "عبد القادر عبدولي",
    "parent_phone": "96599532",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 685,
    "name": "دينا بن عثمان",
    "student_code": "PRV-2026-0173",
    "parent_name": "محمد أمين بن عثمان",
    "parent_phone": "25969445",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1166,
    "name": "رتاج سليمي",
    "student_code": "PRV-2026-F0NFCW",
    "parent_name": "سالمة بنعلي",
    "parent_phone": "97324907",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 689,
    "name": "زيد أولاد أحمد",
    "student_code": "PRV-2026-0177",
    "parent_name": "ابراهيم أولاد أحمد",
    "parent_phone": "22776862",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 692,
    "name": "عبد الرحمان شعيبي",
    "student_code": "PRV-2026-0180",
    "parent_name": "ياسر شعيبي",
    "parent_phone": "98522125",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1666,
    "name": "محمد حسيني",
    "student_code": "PRV-2026-DCAPOZ",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 694,
    "name": "محمد أيسم غربي",
    "student_code": "PRV-2026-0182",
    "parent_name": "الهاشمي",
    "parent_phone": "52750686",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 686,
    "name": "مريم متهني",
    "student_code": "PRV-2026-0174",
    "parent_name": "علي متهني",
    "parent_phone": "55324030",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 688,
    "name": "مريم بوعزيزي",
    "student_code": "PRV-2026-0176",
    "parent_name": "سامي بوعزيزي",
    "parent_phone": "93739144",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 690,
    "name": "يحيى علوي",
    "student_code": "PRV-2026-0178",
    "parent_name": "صابر بن علي",
    "parent_phone": "21609815",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 693,
    "name": "يزيد عثموني",
    "student_code": "PRV-2026-0181",
    "parent_name": "خالد عثموني",
    "parent_phone": "50937450",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1168,
    "name": "يزيد شعيبي",
    "student_code": "PRV-2026-GIRQJW",
    "parent_name": "هيثم شعيبي",
    "parent_phone": "97848245",
    "section_id": 12,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 716,
    "name": "أبرار زعفوري",
    "student_code": "PRV-2026-0204",
    "parent_name": "محمد زعفوري",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 710,
    "name": "أحمد قدري",
    "student_code": "PRV-2026-0198",
    "parent_name": "رباب حسيني",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 741,
    "name": "أحمد غربي",
    "student_code": "PRV-2026-0229",
    "parent_name": "ماهر غربي",
    "parent_phone": "20620126",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 701,
    "name": "ابراهيم علوي",
    "student_code": "PRV-2026-0189",
    "parent_name": "انور علوي",
    "parent_phone": "29166159",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 706,
    "name": "اسراء نصيبي",
    "student_code": "PRV-2026-0194",
    "parent_name": "محمد",
    "parent_phone": "26600791",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 757,
    "name": "الين زياد شعيبي",
    "student_code": "PRV-2026-0245",
    "parent_name": "زياد شعيبي",
    "parent_phone": "54422331",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 714,
    "name": "بيازيد محمدي",
    "student_code": "PRV-2026-0202",
    "parent_name": "ياسين محمدي",
    "parent_phone": "55666578",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 700,
    "name": "تيم الصغير",
    "student_code": "PRV-2026-0188",
    "parent_name": "عصام الصغير",
    "parent_phone": "22168943",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 713,
    "name": "جاد شلباوي",
    "student_code": "PRV-2026-0201",
    "parent_name": "زياد شلباوي",
    "parent_phone": "99814153",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 699,
    "name": "جنى الصغير",
    "student_code": "PRV-2026-0187",
    "parent_name": "عصام الصغير",
    "parent_phone": "22168943",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 709,
    "name": "جوري همامي",
    "student_code": "PRV-2026-0197",
    "parent_name": "وجدي همامي",
    "parent_phone": "58053593",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 707,
    "name": "دينا علياني",
    "student_code": "PRV-2026-0195",
    "parent_name": "محمد علياني",
    "parent_phone": "58924501",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 704,
    "name": "رسلان برقوقي",
    "student_code": "PRV-2026-0192",
    "parent_name": "فوزي برقوقي",
    "parent_phone": "24925381",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 712,
    "name": "روان صغراوي",
    "student_code": "PRV-2026-0200",
    "parent_name": "ياسين بن عبدالقادر",
    "parent_phone": "58713435",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 705,
    "name": "ريان زائدي",
    "student_code": "PRV-2026-0193",
    "parent_name": "علي الصغير زائدي",
    "parent_phone": "95126113",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 711,
    "name": "زيد مراد",
    "student_code": "PRV-2026-0199",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 715,
    "name": "سارة حمدوني",
    "student_code": "PRV-2026-0203",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 697,
    "name": "سندرا شلبي",
    "student_code": "PRV-2026-0185",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 719,
    "name": "فاطمة الزهراء جلالي",
    "student_code": "PRV-2026-0207",
    "parent_name": "زهر الدين جلالي",
    "parent_phone": "96079213",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 702,
    "name": "لجين قمودي",
    "student_code": "PRV-2026-0190",
    "parent_name": "نورالدين قمودي",
    "parent_phone": "29841061",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 718,
    "name": "محمد ياسين عبيدي",
    "student_code": "PRV-2026-0206",
    "parent_name": "توفيق عبيدي",
    "parent_phone": "",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 708,
    "name": "مريم بوزيدي",
    "student_code": "PRV-2026-0196",
    "parent_name": "حسام",
    "parent_phone": "20883946",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 736,
    "name": "مريم قدري",
    "student_code": "PRV-2026-0224",
    "parent_name": "غسان بن علي",
    "parent_phone": "97878144",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1594,
    "name": "مريم حمدوني",
    "student_code": "PRV-2026-00767",
    "parent_name": "محمد الناصر",
    "parent_phone": "99701001",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 703,
    "name": "ميسم حجلاوي",
    "student_code": "PRV-2026-0191",
    "parent_name": "بسام حجلاوي",
    "parent_phone": "97474529",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 717,
    "name": "يحيى جلالي",
    "student_code": "PRV-2026-0205",
    "parent_name": "حاتم جلالي",
    "parent_phone": "23064513",
    "section_id": 13,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 724,
    "name": "أمان الله صغروني",
    "student_code": "PRV-2026-0212",
    "parent_name": "طارق صغروني",
    "parent_phone": "98104505",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 728,
    "name": "أوس جوادي",
    "student_code": "PRV-2026-0216",
    "parent_name": "فوزي جوادي",
    "parent_phone": "99060506",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 723,
    "name": "بشرى بكاري",
    "student_code": "PRV-2026-0211",
    "parent_name": "رقيب بكاري",
    "parent_phone": "98611418",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 720,
    "name": "بيان بوعزيزي",
    "student_code": "PRV-2026-0208",
    "parent_name": "نجى السويسي",
    "parent_phone": "97545015",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1169,
    "name": "جنان حامدي",
    "student_code": "PRV-2026-SGIIUP",
    "parent_name": "محمد الطاهر حامدي",
    "parent_phone": "96158347",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 733,
    "name": "جنى بوعزيزي",
    "student_code": "PRV-2026-0221",
    "parent_name": "منجي بوعزيزي",
    "parent_phone": "22565037",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 730,
    "name": "خديجة بريكي",
    "student_code": "PRV-2026-0218",
    "parent_name": "نضال بريكي",
    "parent_phone": "98162938",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 735,
    "name": "ريان عبدولي",
    "student_code": "PRV-2026-0223",
    "parent_name": "عبد الباسط عبدولي",
    "parent_phone": "29359443",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 727,
    "name": "زكرياء حمدوني",
    "student_code": "PRV-2026-0215",
    "parent_name": "محمد الصالح حمدوني",
    "parent_phone": "55296000",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 739,
    "name": "شهد قيشاوي",
    "student_code": "PRV-2026-0227",
    "parent_name": "عصام قيشاوي",
    "parent_phone": "97790836",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 695,
    "name": "عبد الرحمان عليمي",
    "student_code": "PRV-2026-0183",
    "parent_name": "عادل عليمي",
    "parent_phone": "22087746",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 721,
    "name": "فهد ضواوي",
    "student_code": "PRV-2026-0209",
    "parent_name": "رياض ضواوي",
    "parent_phone": "98101573",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 740,
    "name": "لينا أولاد أحمد",
    "student_code": "PRV-2026-0228",
    "parent_name": "سلمى وناسي",
    "parent_phone": "52021313",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 726,
    "name": "محمد خشناوي",
    "student_code": "PRV-2026-0214",
    "parent_name": "فيصل خشناوي",
    "parent_phone": "21794326",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 734,
    "name": "محمد عزيز النوري",
    "student_code": "PRV-2026-0222",
    "parent_name": "علالة النوري",
    "parent_phone": "29549615",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 738,
    "name": "محمد علي قيشاوي",
    "student_code": "PRV-2026-0226",
    "parent_name": "أمال صغروني",
    "parent_phone": "25617078",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1651,
    "name": "ملاك حمدوني",
    "student_code": "PRV-2026-2YSPGF",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 732,
    "name": "نوران بكاري",
    "student_code": "PRV-2026-0220",
    "parent_name": "قيس بكاري",
    "parent_phone": "24537394",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 737,
    "name": "يحيى العيفي",
    "student_code": "PRV-2026-0225",
    "parent_name": "وليد العيفي",
    "parent_phone": "98667175",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 729,
    "name": "يوسف رابحي",
    "student_code": "PRV-2026-0217",
    "parent_name": "فريد رابحي",
    "parent_phone": "22849626",
    "section_id": 14,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 691,
    "name": "آدم بوعلاقي",
    "student_code": "PRV-2026-0179",
    "parent_name": "ولي أمر",
    "parent_phone": "25503006",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 753,
    "name": "ألاء بوعزيزي",
    "student_code": "PRV-2026-0241",
    "parent_name": "وجدي بوعزيزي",
    "parent_phone": "22176690",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 758,
    "name": "ادريس عوني",
    "student_code": "PRV-2026-0246",
    "parent_name": "هادية بن خليفة",
    "parent_phone": "99939049",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 743,
    "name": "اويس شلبي",
    "student_code": "PRV-2026-0231",
    "parent_name": "نزار شلبي",
    "parent_phone": "53599088",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 752,
    "name": "ايوب ثلجاوي",
    "student_code": "PRV-2026-0240",
    "parent_name": "رياض ثلجاوي",
    "parent_phone": "46366786",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 756,
    "name": "بيرم زينوبي",
    "student_code": "PRV-2026-0244",
    "parent_name": "ناجي زينوبي",
    "parent_phone": "96564985",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1163,
    "name": "تيسير عكرمي",
    "student_code": "PRV-2026-P1RZB9",
    "parent_name": "نزار عكرمي",
    "parent_phone": "97804947",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 748,
    "name": "تيم سعيدي",
    "student_code": "PRV-2026-0236",
    "parent_name": "صبري سعيدي",
    "parent_phone": "22911213",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 749,
    "name": "جاسر مليكي",
    "student_code": "PRV-2026-0237",
    "parent_name": "ولي أمر",
    "parent_phone": "97351724",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 742,
    "name": "ريحان ابراهمي",
    "student_code": "PRV-2026-0230",
    "parent_name": "توفيق ابراهمي",
    "parent_phone": "58444254",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 744,
    "name": "زكرياء قدري",
    "student_code": "PRV-2026-0232",
    "parent_name": "جميل قدري",
    "parent_phone": "98963923",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 751,
    "name": "زينب حرشاني",
    "student_code": "PRV-2026-0239",
    "parent_name": "لطفي حرشاني",
    "parent_phone": "97555921",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 755,
    "name": "سلمى نصيري",
    "student_code": "PRV-2026-0243",
    "parent_name": "سالم نصيري",
    "parent_phone": "51401535",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 750,
    "name": "عمر حمدوني",
    "student_code": "PRV-2026-0238",
    "parent_name": "ثامر حمدوني",
    "parent_phone": "97413320",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 746,
    "name": "مالك جابلي",
    "student_code": "PRV-2026-0234",
    "parent_name": "عبد القادر جابلي",
    "parent_phone": "29601939",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 754,
    "name": "محمد حمدوني",
    "student_code": "PRV-2026-0242",
    "parent_name": "نور الدين حمدوني",
    "parent_phone": "23030962",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1165,
    "name": "محمد عيساوي",
    "student_code": "PRV-2026-N3KOG4",
    "parent_name": "الهاشمي عيساوي",
    "parent_phone": "21805337",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 698,
    "name": "نادين جلالي",
    "student_code": "PRV-2026-0186",
    "parent_name": "محمد بن محمد",
    "parent_phone": "54454648",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1167,
    "name": "يقين احمدي",
    "student_code": "PRV-2026-E8YSFG",
    "parent_name": "ناعم احمدي",
    "parent_phone": "53613447",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 745,
    "name": "يوسف عبدولي",
    "student_code": "PRV-2026-0233",
    "parent_name": "صلاح الدين عبدولي",
    "parent_phone": "25536336",
    "section_id": 15,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 765,
    "name": "آمنة تليلي",
    "student_code": "PRV-2026-0253",
    "parent_name": "علي تليلي",
    "parent_phone": "99574258",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 768,
    "name": "أرسلان يوسفي",
    "student_code": "PRV-2026-0256",
    "parent_name": "بسام يوسفي",
    "parent_phone": "98432937",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 852,
    "name": "ألاء بكاري",
    "student_code": "PRV-2026-0340",
    "parent_name": "فوزي بكاري",
    "parent_phone": "53264534",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1172,
    "name": "أمان الله عيساوي",
    "student_code": "PRV-2026-3TSDD6",
    "parent_name": "الهاشمي عيساوي",
    "parent_phone": "21805337",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 775,
    "name": "أمين عجمي",
    "student_code": "PRV-2026-0263",
    "parent_name": "ياسين عجمي",
    "parent_phone": "98926180",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1170,
    "name": "أيسم بنعمارة",
    "student_code": "PRV-2026-TYLYBC",
    "parent_name": "محمد الأنور بنعمارة",
    "parent_phone": "29578356",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 786,
    "name": "برهان زعفوري",
    "student_code": "PRV-2026-0274",
    "parent_name": "موسى زعفوري",
    "parent_phone": "97690190",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 771,
    "name": "بلسم صماري",
    "student_code": "PRV-2026-0259",
    "parent_name": "سعد صماري",
    "parent_phone": "23092103",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1171,
    "name": "جنى جلالي",
    "student_code": "PRV-2026-T2KL84",
    "parent_name": "أحمد جلالي",
    "parent_phone": "98213223",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 760,
    "name": "حنين حامدي",
    "student_code": "PRV-2026-0248",
    "parent_name": "مروان حامدي",
    "parent_phone": "23982193",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1183,
    "name": "دينا غربي",
    "student_code": "PRV-2026-GJHW29",
    "parent_name": "غيث غربي",
    "parent_phone": "26053678",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 759,
    "name": "روان نصيري",
    "student_code": "PRV-2026-0247",
    "parent_name": "محمد الامين نصيري",
    "parent_phone": "95511976",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 785,
    "name": "روميساء جويلي",
    "student_code": "PRV-2026-0273",
    "parent_name": "حمزة جويلي",
    "parent_phone": "29469770",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1177,
    "name": "زينب منصوري",
    "student_code": "PRV-2026-OFDGRM",
    "parent_name": "محمد العبيدي منصوري",
    "parent_phone": "99140367",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 767,
    "name": "ساندرا بكاري",
    "student_code": "PRV-2026-0255",
    "parent_name": "قيس بكاري",
    "parent_phone": "28178277",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 784,
    "name": "شهد قدري",
    "student_code": "PRV-2026-0272",
    "parent_name": "منذر قدري",
    "parent_phone": "25444671",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 776,
    "name": "لجين هلال",
    "student_code": "PRV-2026-0264",
    "parent_name": "وحيد هلال",
    "parent_phone": "96263405",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 780,
    "name": "لينة جلالي",
    "student_code": "PRV-2026-0268",
    "parent_name": "نبيل جلالي",
    "parent_phone": "99483017",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 820,
    "name": "مريم البتول عبدولي",
    "student_code": "PRV-2026-0308",
    "parent_name": "صلاح الدين عبدولي",
    "parent_phone": "28536336",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 811,
    "name": "معتز علوي",
    "student_code": "PRV-2026-0299",
    "parent_name": "زهير علوي",
    "parent_phone": "99600382",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 772,
    "name": "منتصر نصري",
    "student_code": "PRV-2026-0260",
    "parent_name": "محمد نصري",
    "parent_phone": "40871709",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 764,
    "name": "منيار غربي",
    "student_code": "PRV-2026-0252",
    "parent_name": "عادل غربي",
    "parent_phone": "58035248",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1176,
    "name": "ميار عافي",
    "student_code": "PRV-2026-MOEJJK",
    "parent_name": "محمد العربي عافي",
    "parent_phone": "97724242",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 804,
    "name": "ميار بسام عمري",
    "student_code": "PRV-2026-0292",
    "parent_name": "بسام عمري",
    "parent_phone": "",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 837,
    "name": "ميسون عمائري",
    "student_code": "PRV-2026-0325",
    "parent_name": "مهدي عمائري",
    "parent_phone": "97202887",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 766,
    "name": "نوران بدري",
    "student_code": "PRV-2026-0254",
    "parent_name": "راضي بدري",
    "parent_phone": "29640894",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 774,
    "name": "ياسمين الفرحاني",
    "student_code": "PRV-2026-0262",
    "parent_name": "مراد الفرحاني",
    "parent_phone": "98380618",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1173,
    "name": "ياسين باللعج",
    "student_code": "PRV-2026-PR7XVA",
    "parent_name": "معز بالعج",
    "parent_phone": "98921079",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1185,
    "name": "يزيد ابراهمي",
    "student_code": "PRV-2026-YZJYNV",
    "parent_name": "رضا",
    "parent_phone": "29963318",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 779,
    "name": "يقين شعيبي",
    "student_code": "PRV-2026-0267",
    "parent_name": "عبد السلام شعيبي",
    "parent_phone": "97958832",
    "section_id": 16,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 798,
    "name": "آدم وليد حسيني",
    "student_code": "PRV-2026-0286",
    "parent_name": "وليد حسيني",
    "parent_phone": "58101734",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 777,
    "name": "أسيل يوسفي",
    "student_code": "PRV-2026-0265",
    "parent_name": "ولي أمر",
    "parent_phone": "98306509",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 783,
    "name": "إسراء هاني",
    "student_code": "PRV-2026-0271",
    "parent_name": "بدر الدين هاني",
    "parent_phone": "98252535",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 789,
    "name": "إياد منعم حامدي",
    "student_code": "PRV-2026-0277",
    "parent_name": "منعم حامدي",
    "parent_phone": "55415885",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 794,
    "name": "امان الله جلالي",
    "student_code": "PRV-2026-0282",
    "parent_name": "نبيل جلالي",
    "parent_phone": "99483017",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 790,
    "name": "اميمة غموري",
    "student_code": "PRV-2026-0278",
    "parent_name": "الهاشمي غموري",
    "parent_phone": "99023655",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 795,
    "name": "جود شلباوي",
    "student_code": "PRV-2026-0283",
    "parent_name": "زياد شلباوي",
    "parent_phone": "99814153",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 796,
    "name": "خلود قدري",
    "student_code": "PRV-2026-0284",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 782,
    "name": "رامز شلبي",
    "student_code": "PRV-2026-0270",
    "parent_name": "رامي شلبي",
    "parent_phone": "23680196",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 781,
    "name": "شهد نصيبي",
    "student_code": "PRV-2026-0269",
    "parent_name": "أيمن نصيبي",
    "parent_phone": "28067888",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 806,
    "name": "شهد دالي",
    "student_code": "PRV-2026-0294",
    "parent_name": "عزالدين بن علي",
    "parent_phone": "98476504",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 762,
    "name": "محمد أمير محمودي",
    "student_code": "PRV-2026-0250",
    "parent_name": "خالد محمودي",
    "parent_phone": "93171983",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 769,
    "name": "محمد جود أولاد أحمد",
    "student_code": "PRV-2026-0257",
    "parent_name": "خالد أولاد احمد",
    "parent_phone": "98341035",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 761,
    "name": "مريم حجلاوي",
    "student_code": "PRV-2026-0249",
    "parent_name": "محمد حجلاوي",
    "parent_phone": "97037072",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1184,
    "name": "ملاك عثماني",
    "student_code": "PRV-2026-RG4CVX",
    "parent_name": "طارق",
    "parent_phone": "95822845",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 788,
    "name": "نور منصري",
    "student_code": "PRV-2026-0276",
    "parent_name": "محمد منصري",
    "parent_phone": "97787501",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1179,
    "name": "نورسان دالي",
    "student_code": "PRV-2026-A9KGAK",
    "parent_name": "عبد السلام دالي",
    "parent_phone": "58058982",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 791,
    "name": "يزيد برقوقي",
    "student_code": "PRV-2026-0279",
    "parent_name": "بديع برقوقي",
    "parent_phone": "50499955",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1180,
    "name": "يعقوب شعيبي",
    "student_code": "PRV-2026-VFXFXG",
    "parent_name": "هيثم شعيبي",
    "parent_phone": "97848245",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 793,
    "name": "يوسف غربي",
    "student_code": "PRV-2026-0281",
    "parent_name": "عمار غربي",
    "parent_phone": "98283555",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 803,
    "name": "يوسف صالحي",
    "student_code": "PRV-2026-0291",
    "parent_name": "سامي صالحي",
    "parent_phone": "29158749",
    "section_id": 17,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1186,
    "name": "آلاء قدري",
    "student_code": "PRV-2026-VWPRJF",
    "parent_name": "الهاشمي قدري",
    "parent_phone": "97583300",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 805,
    "name": "آيات الرحمان السعيدي",
    "student_code": "PRV-2026-0293",
    "parent_name": "وائل السعيدي",
    "parent_phone": "41229922",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1669,
    "name": "أمنة عماري",
    "student_code": "PRV-2026-5BBR48",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1647,
    "name": "اسكندر شعيبي",
    "student_code": "PRV-2026-R7TIGM",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 800,
    "name": "الاء قدري",
    "student_code": "PRV-2026-0288",
    "parent_name": "الهاشمي قدري",
    "parent_phone": "97583300",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1648,
    "name": "اياد شعيبي",
    "student_code": "PRV-2026-4AONLI",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1662,
    "name": "بلقيس بوعزيزي",
    "student_code": "PRV-2026-E9NP5S",
    "parent_name": "محمد بوعزيزي",
    "parent_phone": "98730329",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1665,
    "name": "تسنيم حسيني",
    "student_code": "PRV-2026-TRD37L",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 763,
    "name": "جنان غربي",
    "student_code": "PRV-2026-0251",
    "parent_name": "فؤاد غربي",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 809,
    "name": "جنان حسيني",
    "student_code": "PRV-2026-0297",
    "parent_name": "جابر حسيني",
    "parent_phone": "58607904",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1178,
    "name": "رتاج أولاد سيدي علي",
    "student_code": "PRV-2026-LRJ3TK",
    "parent_name": "عصام اولاد سيدي علي",
    "parent_phone": "22138669",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 802,
    "name": "رفا حسيني",
    "student_code": "PRV-2026-0290",
    "parent_name": "الازهر",
    "parent_phone": "98632535",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 801,
    "name": "سارة جامعي",
    "student_code": "PRV-2026-0289",
    "parent_name": "حسين جامعي",
    "parent_phone": "97906235",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 808,
    "name": "فاطمة الزهراء منصري",
    "student_code": "PRV-2026-0296",
    "parent_name": "فايدة",
    "parent_phone": "21270598",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 813,
    "name": "لينة الصغير",
    "student_code": "PRV-2026-0301",
    "parent_name": "مجدي الصغير",
    "parent_phone": "21430934",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 797,
    "name": "مرام مدلل",
    "student_code": "PRV-2026-0285",
    "parent_name": "المنصر مدلل",
    "parent_phone": "99390103",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 815,
    "name": "ملكة حمدوني",
    "student_code": "PRV-2026-0303",
    "parent_name": "منصف حمدوني",
    "parent_phone": "55532013",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 807,
    "name": "مهدي زعفوري",
    "student_code": "PRV-2026-0295",
    "parent_name": "صلاح الدين زعفوري",
    "parent_phone": "",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 814,
    "name": "ميار غربي",
    "student_code": "PRV-2026-0302",
    "parent_name": "عبد القادر",
    "parent_phone": "29384987",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 799,
    "name": "ميسم بياوي",
    "student_code": "PRV-2026-0287",
    "parent_name": "هشام بياوي",
    "parent_phone": "98436109",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 810,
    "name": "ياسمين ناجي",
    "student_code": "PRV-2026-0298",
    "parent_name": "عادل ناجي",
    "parent_phone": "98235617",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 812,
    "name": "يزيد جلالي",
    "student_code": "PRV-2026-0300",
    "parent_name": "نزار جلالي",
    "parent_phone": "21420130",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1175,
    "name": "يسر نوري",
    "student_code": "PRV-2026-KABSGE",
    "parent_name": "سفيان نوري",
    "parent_phone": "94970828",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 792,
    "name": "يسري عوني",
    "student_code": "PRV-2026-0280",
    "parent_name": "فوزي عوني",
    "parent_phone": "93242226",
    "section_id": 18,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 787,
    "name": "آدم حامدي",
    "student_code": "PRV-2026-0275",
    "parent_name": "مروان حامدي",
    "parent_phone": "23268231",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 828,
    "name": "آدم حيدوري",
    "student_code": "PRV-2026-0316",
    "parent_name": "ضو حيدوري",
    "parent_phone": "98295163",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 834,
    "name": "آدم بوعزيزي",
    "student_code": "PRV-2026-0322",
    "parent_name": "ابراهيم بوعزيزي",
    "parent_phone": "20476502",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 818,
    "name": "آمنة مليكي",
    "student_code": "PRV-2026-0306",
    "parent_name": "خليفة مليكي",
    "parent_phone": "26035513",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 838,
    "name": "آمنة مدلل",
    "student_code": "PRV-2026-0326",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 821,
    "name": "إلين بوزيدي",
    "student_code": "PRV-2026-0309",
    "parent_name": "بلال بوزيدي",
    "parent_phone": "92352084",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 826,
    "name": "بلال عبد الباسط حامدي",
    "student_code": "PRV-2026-0314",
    "parent_name": "عبد الباسط حامدي",
    "parent_phone": "95222486",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 823,
    "name": "بلقيس غنيمي",
    "student_code": "PRV-2026-0311",
    "parent_name": "سهيل غنيمي",
    "parent_phone": "97827490",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 830,
    "name": "تسنيم بوعزيزي",
    "student_code": "PRV-2026-0318",
    "parent_name": "أحلام بوعزيزي",
    "parent_phone": "98432541",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 839,
    "name": "جاد السائبي",
    "student_code": "PRV-2026-0327",
    "parent_name": "هشام السائبي",
    "parent_phone": "",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 819,
    "name": "ريما الطويل",
    "student_code": "PRV-2026-0307",
    "parent_name": "حافظ الطويل",
    "parent_phone": "58727752",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 817,
    "name": "زيد مفتاح",
    "student_code": "PRV-2026-0305",
    "parent_name": "حاتم مفتاح",
    "parent_phone": "",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 832,
    "name": "زينب جوادي",
    "student_code": "PRV-2026-0320",
    "parent_name": "محمد ياسين جوادي",
    "parent_phone": "96388208",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 833,
    "name": "ساجد عبدولي",
    "student_code": "PRV-2026-0321",
    "parent_name": "خالد عبدولي",
    "parent_phone": "98104335",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 824,
    "name": "ضياء الدين عافي",
    "student_code": "PRV-2026-0312",
    "parent_name": "مرتضى عافي",
    "parent_phone": "98368203",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 835,
    "name": "عمر قاسمي",
    "student_code": "PRV-2026-0323",
    "parent_name": "زينة ضاوي",
    "parent_phone": "50062133",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 816,
    "name": "فاطمة هرابي",
    "student_code": "PRV-2026-0304",
    "parent_name": "ولي أمر",
    "parent_phone": "94241209",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1181,
    "name": "محمد أمين منصري",
    "student_code": "PRV-2026-UX6TYK",
    "parent_name": "محمد الأسود منصري",
    "parent_phone": "98926112",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1631,
    "name": "محمد أمير حامدي",
    "student_code": "PRV-2026-2F2PRE",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 773,
    "name": "محمد انس حيدري",
    "student_code": "PRV-2026-0261",
    "parent_name": "عادل حيدري",
    "parent_phone": "99248570",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 831,
    "name": "محمد رائف العيفي",
    "student_code": "PRV-2026-0319",
    "parent_name": "مكرم العيفي",
    "parent_phone": "98235897",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 770,
    "name": "مريم عمري",
    "student_code": "PRV-2026-0258",
    "parent_name": "عبد الواحد عمري",
    "parent_phone": "23243729",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 827,
    "name": "ياسين أحمدي",
    "student_code": "PRV-2026-0315",
    "parent_name": "فهيم احمدي",
    "parent_phone": "28669691",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1174,
    "name": "يوسف شابي",
    "student_code": "PRV-2026-Z92C04",
    "parent_name": "صلاح الدين شابي",
    "parent_phone": "54070770",
    "section_id": 19,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 851,
    "name": "آية العيفي",
    "student_code": "PRV-2026-0339",
    "parent_name": "هيثم العيفي",
    "parent_phone": "97407504",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 853,
    "name": "أحمد ثلجاوي",
    "student_code": "PRV-2026-0341",
    "parent_name": "رياض ثلجاوي",
    "parent_phone": "46366786",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 859,
    "name": "الياس اولاد احمد بن علي",
    "student_code": "PRV-2026-0347",
    "parent_name": "حسن اولاد احمد بن علي",
    "parent_phone": "",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 845,
    "name": "براءة سليماني",
    "student_code": "PRV-2026-0333",
    "parent_name": "محمد الهادي سليماني",
    "parent_phone": "58364950",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 841,
    "name": "بيرم العيفي",
    "student_code": "PRV-2026-0329",
    "parent_name": "بلال العيفي",
    "parent_phone": "22850240",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 822,
    "name": "جاد عافي",
    "student_code": "PRV-2026-0310",
    "parent_name": "خالد عافي",
    "parent_phone": "58225669",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 855,
    "name": "جود شهبي",
    "student_code": "PRV-2026-0343",
    "parent_name": "أكرم شهبي",
    "parent_phone": "98190002",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 840,
    "name": "حمزة حامدي",
    "student_code": "PRV-2026-0328",
    "parent_name": "هيثم حامدي",
    "parent_phone": "55371009",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 847,
    "name": "ريناد نصري",
    "student_code": "PRV-2026-0335",
    "parent_name": "محسن نصري",
    "parent_phone": "98680231",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 854,
    "name": "شاهين يوسفي",
    "student_code": "PRV-2026-0342",
    "parent_name": "سمير يوسفي",
    "parent_phone": "98313976",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 848,
    "name": "عبد الرحمان برهومي",
    "student_code": "PRV-2026-0336",
    "parent_name": "منجي برهومي",
    "parent_phone": "97352882",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 846,
    "name": "ليان عماري",
    "student_code": "PRV-2026-0334",
    "parent_name": "عماد عماري",
    "parent_phone": "28768185",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 849,
    "name": "مؤيد ابراهمي",
    "student_code": "PRV-2026-0337",
    "parent_name": "عبد القادر ابراهمي",
    "parent_phone": "29711056",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 844,
    "name": "محمد عبدولي",
    "student_code": "PRV-2026-0332",
    "parent_name": "ميلاد عبدولي",
    "parent_phone": "97108288",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 825,
    "name": "مريم سمعلي",
    "student_code": "PRV-2026-0313",
    "parent_name": "ولي أمر",
    "parent_phone": "94916006",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 856,
    "name": "مصعب بوعزيزي",
    "student_code": "PRV-2026-0344",
    "parent_name": "وجدي بوعزيزي",
    "parent_phone": "22090893",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 778,
    "name": "ملاك ميري",
    "student_code": "PRV-2026-0266",
    "parent_name": "بسام ميري",
    "parent_phone": "",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 857,
    "name": "ميار وليد عمري",
    "student_code": "PRV-2026-0345",
    "parent_name": "وليد عمري",
    "parent_phone": "21843837",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 850,
    "name": "ميس قادري",
    "student_code": "PRV-2026-0338",
    "parent_name": "عماد قادري",
    "parent_phone": "29574656",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 858,
    "name": "ياسمين نصيبي",
    "student_code": "PRV-2026-0346",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1182,
    "name": "ياسين عمري",
    "student_code": "PRV-2026-HVMUVR",
    "parent_name": "محمود عمري",
    "parent_phone": "54446991",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 836,
    "name": "يحي عواني",
    "student_code": "PRV-2026-0324",
    "parent_name": "فوزي عواني",
    "parent_phone": "98710270",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 829,
    "name": "يحيى حسيني",
    "student_code": "PRV-2026-0317",
    "parent_name": "ابراهيم حسيني",
    "parent_phone": "29890796",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 843,
    "name": "يحيى زايدي",
    "student_code": "PRV-2026-0331",
    "parent_name": "محفوظ زايدي",
    "parent_phone": "",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 842,
    "name": "يحيى بن ياسين بوعزيزي",
    "student_code": "PRV-2026-0330",
    "parent_name": "ياسين بوعزيزي",
    "parent_phone": "98323695",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 970,
    "name": "يوسف فرجاني",
    "student_code": "PRV-2026-0460",
    "parent_name": "فيصل فرجاني",
    "parent_phone": "55554522",
    "section_id": 20,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 876,
    "name": "آدم نصيبي",
    "student_code": "PRV-2026-0364",
    "parent_name": "ولي أمر",
    "parent_phone": "22267929",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 866,
    "name": "آمنة بدري",
    "student_code": "PRV-2026-0354",
    "parent_name": "ولي أمر",
    "parent_phone": "97916213",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 886,
    "name": "أحمد نصيبي",
    "student_code": "PRV-2026-0374",
    "parent_name": "رمزي نصيبي",
    "parent_phone": "54998005",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 880,
    "name": "ألين نصري",
    "student_code": "PRV-2026-0368",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 869,
    "name": "إيلاف بياوي",
    "student_code": "PRV-2026-0357",
    "parent_name": "ولي أمر",
    "parent_phone": "98436109",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 864,
    "name": "اية عافي",
    "student_code": "PRV-2026-0352",
    "parent_name": "عبدالباسط عافي",
    "parent_phone": "25947771",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 871,
    "name": "جنان بن بوقرة",
    "student_code": "PRV-2026-0359",
    "parent_name": "حنان زينوبي",
    "parent_phone": "24628978",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 868,
    "name": "جوري الطاوني",
    "student_code": "PRV-2026-0356",
    "parent_name": "ولي أمر",
    "parent_phone": "28429142",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 878,
    "name": "خالد البيولي",
    "student_code": "PRV-2026-0366",
    "parent_name": "ولي أمر",
    "parent_phone": "25361499",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 881,
    "name": "دعاء صغروني",
    "student_code": "PRV-2026-0369",
    "parent_name": "فيصل صغروني",
    "parent_phone": "20532079",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 865,
    "name": "رؤى قدري",
    "student_code": "PRV-2026-0353",
    "parent_name": "عمار قدري",
    "parent_phone": "55924055",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 874,
    "name": "رفيف قدري",
    "student_code": "PRV-2026-0362",
    "parent_name": "رضا قدري",
    "parent_phone": "98235741",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 861,
    "name": "روميساء شعيبي",
    "student_code": "PRV-2026-0349",
    "parent_name": "ولي أمر",
    "parent_phone": "97786125",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 873,
    "name": "ريان قدري",
    "student_code": "PRV-2026-0361",
    "parent_name": "عماد قدري",
    "parent_phone": "98680336",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 887,
    "name": "زكرياء أولاد أحمد",
    "student_code": "PRV-2026-0375",
    "parent_name": "حسن اولاد أحمد",
    "parent_phone": "92613695",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 872,
    "name": "زينب شابي",
    "student_code": "PRV-2026-0360",
    "parent_name": "ولي أمر",
    "parent_phone": "98645125",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 862,
    "name": "ساجد عيساوي",
    "student_code": "PRV-2026-0350",
    "parent_name": "سالم عيساوي",
    "parent_phone": "29227614",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 870,
    "name": "سجود بوساحة",
    "student_code": "PRV-2026-0358",
    "parent_name": "ولي أمر",
    "parent_phone": "40190192",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 875,
    "name": "سجود بلومي",
    "student_code": "PRV-2026-0363",
    "parent_name": "فيصل بلومي",
    "parent_phone": "22926725",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 883,
    "name": "سليمة أحمدي",
    "student_code": "PRV-2026-0371",
    "parent_name": "صابر أحمدي",
    "parent_phone": "52737174",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 915,
    "name": "شهد عاشوري",
    "student_code": "PRV-2026-0404",
    "parent_name": "مراد عاشوري",
    "parent_phone": "29325670",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 867,
    "name": "طه حامدي",
    "student_code": "PRV-2026-0355",
    "parent_name": "يوسف حامدي",
    "parent_phone": "96185672",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 860,
    "name": "محمد أنس نصيبي",
    "student_code": "PRV-2026-0348",
    "parent_name": "عبد الوهاب نصيبي",
    "parent_phone": "29410327",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 885,
    "name": "محمد عمارة عمائري",
    "student_code": "PRV-2026-0373",
    "parent_name": "ولي أمر",
    "parent_phone": "97202887",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 964,
    "name": "معتز غربي",
    "student_code": "PRV-2026-0454",
    "parent_name": "ماهر غربي",
    "parent_phone": "20620126",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 877,
    "name": "ملاك جلالي",
    "student_code": "PRV-2026-0365",
    "parent_name": "عبد القادر جلالي",
    "parent_phone": "97243985",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 918,
    "name": "ميرال منصوري",
    "student_code": "PRV-2026-0407",
    "parent_name": "بلال منصوري",
    "parent_phone": "97867469",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 879,
    "name": "نذير غربي",
    "student_code": "PRV-2026-0367",
    "parent_name": "سارة حسيني",
    "parent_phone": "58894986",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 863,
    "name": "هبة التومي",
    "student_code": "PRV-2026-0351",
    "parent_name": "ولي أمر",
    "parent_phone": "98989859",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 882,
    "name": "ياسمين عوني",
    "student_code": "PRV-2026-0370",
    "parent_name": "سماح دلهومي",
    "parent_phone": "98522254",
    "section_id": 21,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1406,
    "name": "آدم حامدي",
    "student_code": "PRV-2026-00579",
    "parent_name": "سالم حامدي",
    "parent_phone": "98541139",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 904,
    "name": "أحمد غانمي",
    "student_code": "PRV-2026-0393",
    "parent_name": "ولي أمر",
    "parent_phone": "98922076",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1197,
    "name": "أحمد صالحي",
    "student_code": "PRV-2026-XYRBFV",
    "parent_name": "الهادي صالحي",
    "parent_phone": "55238432",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 895,
    "name": "أريام جمني",
    "student_code": "PRV-2026-0383",
    "parent_name": "معز",
    "parent_phone": "25324504",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 905,
    "name": "أسماء حامدي",
    "student_code": "PRV-2026-0394",
    "parent_name": "ولي أمر",
    "parent_phone": "97787095",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 894,
    "name": "إسلام رقيق",
    "student_code": "PRV-2026-0382",
    "parent_name": "بوعلي الرقيق",
    "parent_phone": "29679162",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 892,
    "name": "الين صالحي",
    "student_code": "PRV-2026-0380",
    "parent_name": "معز صالحي",
    "parent_phone": "98177503",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 910,
    "name": "اياد جمال",
    "student_code": "PRV-2026-0399",
    "parent_name": "صابر جمال",
    "parent_phone": "97602001",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 909,
    "name": "اياس جمال",
    "student_code": "PRV-2026-0398",
    "parent_name": "صابر جمال",
    "parent_phone": "97602001",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 890,
    "name": "بلقيس بريكي",
    "student_code": "PRV-2026-0378",
    "parent_name": "فوزي بريكي",
    "parent_phone": "27519601",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 893,
    "name": "بيرم بكاري",
    "student_code": "PRV-2026-0381",
    "parent_name": "رقيب بكاري",
    "parent_phone": "98611418",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 902,
    "name": "بيرم جلالي",
    "student_code": "PRV-2026-0390",
    "parent_name": "أحمد جلالي",
    "parent_phone": "98479677",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 898,
    "name": "تيسير حمدي",
    "student_code": "PRV-2026-0386",
    "parent_name": "قيس حمدي",
    "parent_phone": "55213353",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 913,
    "name": "تيم الله غربي",
    "student_code": "PRV-2026-0402",
    "parent_name": "ولي أمر",
    "parent_phone": "26246651",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 889,
    "name": "جنان بريكي",
    "student_code": "PRV-2026-0377",
    "parent_name": "كريم بريكي",
    "parent_phone": "92590690",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1200,
    "name": "جود بنت محمد الطاهر حامدي",
    "student_code": "PRV-2026-EPGQPN",
    "parent_name": "محمد الطاهر حامدي",
    "parent_phone": "96158347",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 896,
    "name": "جوري حربيط",
    "student_code": "PRV-2026-0384",
    "parent_name": "جمال حربيط",
    "parent_phone": "93917720",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1203,
    "name": "سيلين حناشي",
    "student_code": "PRV-2026-JHVE6V",
    "parent_name": "منجي حناشي",
    "parent_phone": "25665201",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1187,
    "name": "طه جلالي",
    "student_code": "PRV-2026-GTBC33",
    "parent_name": "أحمدجلالي",
    "parent_phone": "98213223",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 907,
    "name": "عبد الودود عليمي",
    "student_code": "PRV-2026-0396",
    "parent_name": "عادل عليمي",
    "parent_phone": "22087746",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 911,
    "name": "عمر العيفي",
    "student_code": "PRV-2026-0400",
    "parent_name": "ولي أمر",
    "parent_phone": "98667175",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 891,
    "name": "لميس نويصر",
    "student_code": "PRV-2026-0379",
    "parent_name": "محمد نويصر",
    "parent_phone": "58232693",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 899,
    "name": "ليان زائدي",
    "student_code": "PRV-2026-0387",
    "parent_name": "علي الصغير زائدي",
    "parent_phone": "95126113",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 901,
    "name": "محمد عزيز عبدولي",
    "student_code": "PRV-2026-0389",
    "parent_name": "ولي أمر",
    "parent_phone": "97352778",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 908,
    "name": "مريم منافقي",
    "student_code": "PRV-2026-0397",
    "parent_name": "ولي أمر",
    "parent_phone": "20408261",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1190,
    "name": "ميار جلالي",
    "student_code": "PRV-2026-IQXRO2",
    "parent_name": "عبد الباسط جلالي",
    "parent_phone": "93285258",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 888,
    "name": "ميسم قدري",
    "student_code": "PRV-2026-0376",
    "parent_name": "سماعيل قدري",
    "parent_phone": "95654455",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 928,
    "name": "نوران بوعزيزي",
    "student_code": "PRV-2026-0417",
    "parent_name": "محمد بشير بوعزيزي",
    "parent_phone": "98106968",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 900,
    "name": "يوسف ضاوي",
    "student_code": "PRV-2026-0388",
    "parent_name": "رجاء برقوقي",
    "parent_phone": "",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1189,
    "name": "يوسف العيفي",
    "student_code": "PRV-2026-0YXAU8",
    "parent_name": "أمين العيفي",
    "parent_phone": "24663650",
    "section_id": 22,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1204,
    "name": "أمين بنعلي",
    "student_code": "PRV-2026-DBQQHA",
    "parent_name": "العيد بنعلي",
    "parent_phone": "97546436",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1193,
    "name": "أوس نصيري",
    "student_code": "PRV-2026-ROSVK6",
    "parent_name": "بشير نصيري",
    "parent_phone": "58721544",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 914,
    "name": "أيوب نوري",
    "student_code": "PRV-2026-0403",
    "parent_name": "راشد نوري",
    "parent_phone": "23408613",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 959,
    "name": "إسراء حسيني",
    "student_code": "PRV-2026-0449",
    "parent_name": "ولي أمر",
    "parent_phone": "98335929",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 929,
    "name": "ابرار عبدولي",
    "student_code": "PRV-2026-0418",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 922,
    "name": "الين حناشي",
    "student_code": "PRV-2026-0411",
    "parent_name": "زهير حناشي",
    "parent_phone": "98610015",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1199,
    "name": "الين حمدوني",
    "student_code": "PRV-2026-V2FQEG",
    "parent_name": "محمد الصالح حمدوني",
    "parent_phone": "29033048",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1595,
    "name": "بيان غربي",
    "student_code": "PRV-2026-00768",
    "parent_name": "زهير غربي",
    "parent_phone": "97915982",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 925,
    "name": "تقى بدري",
    "student_code": "PRV-2026-0414",
    "parent_name": "راضي بدري",
    "parent_phone": "29109410",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 932,
    "name": "ريما حامدي",
    "student_code": "PRV-2026-0421",
    "parent_name": "عفيف حامدي",
    "parent_phone": "98913466",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 912,
    "name": "زينب نصيبي",
    "student_code": "PRV-2026-0401",
    "parent_name": "ولي أمر",
    "parent_phone": "99417018",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 919,
    "name": "ساجد غابري",
    "student_code": "PRV-2026-0408",
    "parent_name": "شوقي غابري",
    "parent_phone": "20969173",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 923,
    "name": "عائشة بن عثمان",
    "student_code": "PRV-2026-0412",
    "parent_name": "محمد أمين بن عثمان",
    "parent_phone": "25969445",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 924,
    "name": "لجين قاسمي",
    "student_code": "PRV-2026-0413",
    "parent_name": "ولي أمر",
    "parent_phone": "97867310",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 917,
    "name": "مريم جلالي",
    "student_code": "PRV-2026-0406",
    "parent_name": "ولي أمر",
    "parent_phone": "96097213",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 934,
    "name": "مريم سالم نصيري",
    "student_code": "PRV-2026-0423",
    "parent_name": "سالم نصيري",
    "parent_phone": "51407340",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 930,
    "name": "مريم فريد نصيري",
    "student_code": "PRV-2026-0419",
    "parent_name": "فريد نصيري",
    "parent_phone": "41086486",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 921,
    "name": "معاذ عمري",
    "student_code": "PRV-2026-0410",
    "parent_name": "ولي أمر",
    "parent_phone": "97768587",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 926,
    "name": "ملاك علياني",
    "student_code": "PRV-2026-0415",
    "parent_name": "محمد علياني",
    "parent_phone": "58924501",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 920,
    "name": "مهدي هاني",
    "student_code": "PRV-2026-0409",
    "parent_name": "احمد",
    "parent_phone": "29417169",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 916,
    "name": "ميار زايدي",
    "student_code": "PRV-2026-0405",
    "parent_name": "محفوظ زايدي",
    "parent_phone": "55723682",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 931,
    "name": "نرجس بوعزيزي",
    "student_code": "PRV-2026-0420",
    "parent_name": "الأمين بوعزيزي",
    "parent_phone": "98235719",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 933,
    "name": "هديل السويسي",
    "student_code": "PRV-2026-0422",
    "parent_name": "ولي أمر",
    "parent_phone": "97852129",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 935,
    "name": "ياسمين أحمدي",
    "student_code": "PRV-2026-0425",
    "parent_name": "وليد أحمدي",
    "parent_phone": "52915814",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 937,
    "name": "يحيى كرمي",
    "student_code": "PRV-2026-0427",
    "parent_name": "ولي أمر",
    "parent_phone": "23049976",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 903,
    "name": "يزيد هاني",
    "student_code": "PRV-2026-0391",
    "parent_name": "هالة حمدوني",
    "parent_phone": "58381895",
    "section_id": 23,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 952,
    "name": "أمير صخري",
    "student_code": "PRV-2026-0442",
    "parent_name": "منور صخري",
    "parent_phone": "94717540",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 948,
    "name": "أمينة عافي",
    "student_code": "PRV-2026-0438",
    "parent_name": "رضا عافي",
    "parent_phone": "21809222",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 945,
    "name": "بلقيس صعدولي",
    "student_code": "PRV-2026-0435",
    "parent_name": "ولي أمر",
    "parent_phone": "97095283",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 938,
    "name": "تقي مصباحي",
    "student_code": "PRV-2026-0428",
    "parent_name": "ولي أمر",
    "parent_phone": "97559067",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1649,
    "name": "جاد شعيبي",
    "student_code": "PRV-2026-PX2T84",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 957,
    "name": "رزان صغراوي",
    "student_code": "PRV-2026-0447",
    "parent_name": "عماد صغراوي",
    "parent_phone": "58615886",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 961,
    "name": "زينب قدري",
    "student_code": "PRV-2026-0451",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 946,
    "name": "سليم بوعزيزي",
    "student_code": "PRV-2026-0436",
    "parent_name": "أحلام بوعزيزي",
    "parent_phone": "98432541",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 955,
    "name": "عبد القادر بوعلاقي",
    "student_code": "PRV-2026-0445",
    "parent_name": "فتحي بوعلاقي",
    "parent_phone": "",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 960,
    "name": "غفران زعفوري",
    "student_code": "PRV-2026-0450",
    "parent_name": "محمد زعفوري",
    "parent_phone": "",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1664,
    "name": "قدس حسيني",
    "student_code": "PRV-2026-AGZHBY",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 951,
    "name": "كنزة براهمي",
    "student_code": "PRV-2026-0441",
    "parent_name": "مراد ابراهمي",
    "parent_phone": "22313522",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 943,
    "name": "مجيب الرحمان سويسي",
    "student_code": "PRV-2026-0433",
    "parent_name": "قيس سويسي",
    "parent_phone": "99314481",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 941,
    "name": "محمد أمين نصري",
    "student_code": "PRV-2026-0431",
    "parent_name": "ولي أمر",
    "parent_phone": "23410490",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 942,
    "name": "مريم عبدولي",
    "student_code": "PRV-2026-0432",
    "parent_name": "ولي أمر",
    "parent_phone": "98680298",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 956,
    "name": "ميار بورويسي",
    "student_code": "PRV-2026-0446",
    "parent_name": "ولي أمر",
    "parent_phone": "98680349",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 947,
    "name": "هبة الله عمري",
    "student_code": "PRV-2026-0437",
    "parent_name": "ميلاد عمري",
    "parent_phone": "21326450",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 949,
    "name": "ياسمين خصخوصي",
    "student_code": "PRV-2026-0439",
    "parent_name": "فريد خصخوصي",
    "parent_phone": "98533547",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 953,
    "name": "يعقوب حامدي",
    "student_code": "PRV-2026-0443",
    "parent_name": "منصف حامدي",
    "parent_phone": "97523452",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1293,
    "name": "يمنى حاجبي",
    "student_code": "PRV-2026-E8A2P2",
    "parent_name": "زياد حاجبي",
    "parent_phone": "58840121",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 958,
    "name": "يوسف نصيبي",
    "student_code": "PRV-2026-0448",
    "parent_name": "ولي أمر",
    "parent_phone": "27302322",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 940,
    "name": "يوسف براهمي",
    "student_code": "PRV-2026-0430",
    "parent_name": "توفيق براهمي",
    "parent_phone": "99922956",
    "section_id": 24,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 906,
    "name": "آدم هاني",
    "student_code": "PRV-2026-0395",
    "parent_name": "ولي أمر",
    "parent_phone": "55858904",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 965,
    "name": "آدم نايلي",
    "student_code": "PRV-2026-0455",
    "parent_name": "معز نايلي",
    "parent_phone": "22164124",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 981,
    "name": "آدم تليلي",
    "student_code": "PRV-2026-0471",
    "parent_name": "ولي أمر",
    "parent_phone": "22939917",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 983,
    "name": "آلاء مصباحي",
    "student_code": "PRV-2026-0473",
    "parent_name": "السيد مصباحي",
    "parent_phone": "96391278",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 979,
    "name": "أريام حمدوني",
    "student_code": "PRV-2026-0469",
    "parent_name": "توفيق حمدوني",
    "parent_phone": "93001671",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 975,
    "name": "أسيل بوعزيزي",
    "student_code": "PRV-2026-0465",
    "parent_name": "عبد الرحمان بوعزيزي",
    "parent_phone": "22007790",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 977,
    "name": "أمان الله دالي",
    "student_code": "PRV-2026-0467",
    "parent_name": "حمادي دالي",
    "parent_phone": "44145403",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 966,
    "name": "أنس جلالي",
    "student_code": "PRV-2026-0456",
    "parent_name": "ولي أمر",
    "parent_phone": "40775478",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 976,
    "name": "أيوب غانمي",
    "student_code": "PRV-2026-0466",
    "parent_name": "ولي أمر",
    "parent_phone": "97926252",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 967,
    "name": "تيسير نصري",
    "student_code": "PRV-2026-0457",
    "parent_name": "فيصل نصري",
    "parent_phone": "97639280",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 978,
    "name": "جود حامدي",
    "student_code": "PRV-2026-0468",
    "parent_name": "مختار حامدي",
    "parent_phone": "54009005",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 973,
    "name": "سجى بدري",
    "student_code": "PRV-2026-0463",
    "parent_name": "عبد الرؤوف بدري",
    "parent_phone": "97244163",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 984,
    "name": "شاهين سعيدي",
    "student_code": "PRV-2026-0474",
    "parent_name": "شكر سعيدي",
    "parent_phone": "29037558",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 971,
    "name": "شيماء هرابي",
    "student_code": "PRV-2026-0461",
    "parent_name": "عصام هرابي",
    "parent_phone": "51548695",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1191,
    "name": "فردوس حجلاوي",
    "student_code": "PRV-2026-GKESA3",
    "parent_name": "نورالدين حجلاوي",
    "parent_phone": "29046260",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 969,
    "name": "محمد عماري",
    "student_code": "PRV-2026-0459",
    "parent_name": "ولي أمر",
    "parent_phone": "58540800",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1294,
    "name": "محمد أزاد رابحي",
    "student_code": "PRV-2026-UD20BS",
    "parent_name": "عادل رابحي",
    "parent_phone": "24406023",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 963,
    "name": "محمد آزاد رابحي",
    "student_code": "PRV-2026-0453",
    "parent_name": "عادل رابحي",
    "parent_phone": "24406023",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 968,
    "name": "محمد ضياء براهمي",
    "student_code": "PRV-2026-0458",
    "parent_name": "سمير ابراهمي",
    "parent_phone": "98990050",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1630,
    "name": "محمد عمارة عمائري",
    "student_code": "PRV-2026-0958",
    "parent_name": "مهدي عمائري",
    "parent_phone": "97202887",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 962,
    "name": "مريم عزري",
    "student_code": "PRV-2026-0452",
    "parent_name": "مقداد عزري",
    "parent_phone": "54314187",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 982,
    "name": "مريم عواني",
    "student_code": "PRV-2026-0472",
    "parent_name": "فوزي عواني",
    "parent_phone": "98710270",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 944,
    "name": "ياسمين حسيني",
    "student_code": "PRV-2026-0434",
    "parent_name": "ابراهيم حسيني",
    "parent_phone": "29890796",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 980,
    "name": "ياسمين قدري",
    "student_code": "PRV-2026-0470",
    "parent_name": "منجي قدري",
    "parent_phone": "29478428",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 974,
    "name": "يعقوب علوي",
    "student_code": "PRV-2026-0464",
    "parent_name": "صابر علوي",
    "parent_phone": "21609815",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 884,
    "name": "يوسف قاسم",
    "student_code": "PRV-2026-0372",
    "parent_name": "عادل قاسم",
    "parent_phone": "97482484",
    "section_id": 25,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1196,
    "name": "أحمد حمدوني",
    "student_code": "PRV-2026-HP04OP",
    "parent_name": "جمال حمدوني",
    "parent_phone": "97922838",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1632,
    "name": "ايسر عمري",
    "student_code": "PRV-2026-PYOK5F",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 985,
    "name": "بيرم منافقي",
    "student_code": "PRV-2026-0475",
    "parent_name": "رضا منافقي",
    "parent_phone": "98591481",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 939,
    "name": "حسان بكاري",
    "student_code": "PRV-2026-0429",
    "parent_name": "زهير بكاري",
    "parent_phone": "40938480",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 936,
    "name": "رزان شعيبي",
    "student_code": "PRV-2026-0426",
    "parent_name": "مهدي شعيبي",
    "parent_phone": "52357717",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 972,
    "name": "رسلان حجلاوي",
    "student_code": "PRV-2026-0462",
    "parent_name": "ولي أمر",
    "parent_phone": "96155886",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1192,
    "name": "ساجد عجمي",
    "student_code": "PRV-2026-AZRMDQ",
    "parent_name": "الهادي عجمي",
    "parent_phone": "96273141",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1608,
    "name": "سارة الدالي",
    "student_code": "PRV-2026-00781",
    "parent_name": "عماد",
    "parent_phone": "95839077",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1202,
    "name": "ضياء الدين محمودي",
    "student_code": "PRV-2026-DD8HOF",
    "parent_name": "ناجي محمودي",
    "parent_phone": "22461666",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 897,
    "name": "فهد غربي",
    "student_code": "PRV-2026-0385",
    "parent_name": "ولي أمر",
    "parent_phone": "58023472",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1188,
    "name": "مؤمن بوعلاقي",
    "student_code": "PRV-2026-0NABZ4",
    "parent_name": "انور بوعلاقي",
    "parent_phone": "40037727",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1195,
    "name": "محمد أمن نوري",
    "student_code": "PRV-2026-APGTQ6",
    "parent_name": "سفيان نوري",
    "parent_phone": "94970828",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1607,
    "name": "محمد علي زعفوري",
    "student_code": "PRV-2026-00780",
    "parent_name": "عبد الحميد",
    "parent_phone": "97420389",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1650,
    "name": "محمد عزيز حمدوني",
    "student_code": "PRV-2026-EG53BT",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 954,
    "name": "محمد علي برقوقي",
    "student_code": "PRV-2026-0444",
    "parent_name": "ولي أمر",
    "parent_phone": "98429994",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1661,
    "name": "معاذ منافقي",
    "student_code": "PRV-2026-BRXKPQ",
    "parent_name": "عادل منافقي",
    "parent_phone": "98727603",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 927,
    "name": "ميسم عبدولي",
    "student_code": "PRV-2026-0416",
    "parent_name": "عبد القادر عبدولي",
    "parent_phone": "96599532",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1198,
    "name": "ياسمين مصباحي",
    "student_code": "PRV-2026-ARWGNR",
    "parent_name": "محمد مصباحي",
    "parent_phone": "29435935",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1201,
    "name": "ياسمين زعفوري",
    "student_code": "PRV-2026-ZXZXPE",
    "parent_name": "شفيق زعفوري",
    "parent_phone": "97999632",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1606,
    "name": "يعقوب شلبي",
    "student_code": "PRV-2026-00779",
    "parent_name": "منجي",
    "parent_phone": "97189322",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1194,
    "name": "يقين عبادي",
    "student_code": "PRV-2026-LJVGPF",
    "parent_name": "حافظ عبادي",
    "parent_phone": "95563941",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 950,
    "name": "يمنى خضراوي",
    "student_code": "PRV-2026-0440",
    "parent_name": "ياسين خضراوي",
    "parent_phone": "98433402",
    "section_id": 47,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 987,
    "name": "آدم حجلاوي",
    "student_code": "PRV-2026-0477",
    "parent_name": "وسيم حجلاوي",
    "parent_phone": "98371321",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 992,
    "name": "آسر عبدولي",
    "student_code": "PRV-2026-0482",
    "parent_name": "بسام عبدولي",
    "parent_phone": "97016565",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1009,
    "name": "أحمد عيساوي",
    "student_code": "PRV-2026-0499",
    "parent_name": "ولي أمر",
    "parent_phone": "98243747",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1423,
    "name": "أحمد حامدي",
    "student_code": "PRV-2026-00596",
    "parent_name": "منعم حامدي",
    "parent_phone": "55415885",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1032,
    "name": "ألاء عثموني",
    "student_code": "PRV-2026-0522",
    "parent_name": "محسن عثموني",
    "parent_phone": "97137708",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 988,
    "name": "أمير زعفوري",
    "student_code": "PRV-2026-0478",
    "parent_name": "حاتم زعفوري",
    "parent_phone": "28731650",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1010,
    "name": "أنس بدري",
    "student_code": "PRV-2026-0500",
    "parent_name": "فيصل بدري",
    "parent_phone": "58290384",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1214,
    "name": "أنس مصباحي",
    "student_code": "PRV-2026-7BFP61",
    "parent_name": "محمد مصباحي",
    "parent_phone": "29435935",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1408,
    "name": "أنس جلالي",
    "student_code": "PRV-2026-00581",
    "parent_name": "صالح جلالي",
    "parent_phone": "",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 997,
    "name": "إياس مراد",
    "student_code": "PRV-2026-0487",
    "parent_name": "ولي أمر",
    "parent_phone": "22008049",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1064,
    "name": "امير برقوقي",
    "student_code": "PRV-2026-0554",
    "parent_name": "محمد الصافي برقوقي",
    "parent_phone": "29039694",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1018,
    "name": "تقوى زعفوري",
    "student_code": "PRV-2026-0508",
    "parent_name": "ولي أمر",
    "parent_phone": "97690190",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 999,
    "name": "دريد علي",
    "student_code": "PRV-2026-0489",
    "parent_name": "ولي أمر",
    "parent_phone": "28721701",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1008,
    "name": "رنا هاني",
    "student_code": "PRV-2026-0498",
    "parent_name": "حاتم هاني",
    "parent_phone": "28125466",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1208,
    "name": "سامي مرزوقي",
    "student_code": "PRV-2026-PKOUPC",
    "parent_name": "السعيدي مرزوقي",
    "parent_phone": "24810652",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1056,
    "name": "سليم منصري",
    "student_code": "PRV-2026-0546",
    "parent_name": "عمر منصري",
    "parent_phone": "97204499",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 986,
    "name": "عائشة عليمي",
    "student_code": "PRV-2026-0476",
    "parent_name": "فتحي عليمي",
    "parent_phone": "23116233",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1007,
    "name": "فاطمة الزهراء سعيدي",
    "student_code": "PRV-2026-0497",
    "parent_name": "صبري سعيدي",
    "parent_phone": "22911213",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1045,
    "name": "محمد تليلي",
    "student_code": "PRV-2026-0535",
    "parent_name": "ولي أمر",
    "parent_phone": "95221649",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1627,
    "name": "محمد امين تلمودي",
    "student_code": "PRV-2026-0955",
    "parent_name": "لطفي تلمودي",
    "parent_phone": "50901946",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1082,
    "name": "محمد يزيد قدري",
    "student_code": "PRV-2026-0572",
    "parent_name": "غسان قدري",
    "parent_phone": "97878144",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1024,
    "name": "مريم حمدي",
    "student_code": "PRV-2026-0514",
    "parent_name": "قيس حمدي",
    "parent_phone": "55213353",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1077,
    "name": "ميار قمودي",
    "student_code": "PRV-2026-0567",
    "parent_name": "ولي أمر",
    "parent_phone": "21769125",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1002,
    "name": "ميرا أولاد العيفة",
    "student_code": "PRV-2026-0492",
    "parent_name": "سمير أولاد العيفة",
    "parent_phone": "23625215",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1074,
    "name": "ندى حجلاوي",
    "student_code": "PRV-2026-0564",
    "parent_name": "قادري حجلاوي",
    "parent_phone": "",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 989,
    "name": "نور الله عامري",
    "student_code": "PRV-2026-0479",
    "parent_name": "عمار عامري",
    "parent_phone": "54416185",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 998,
    "name": "نورسين براهمي",
    "student_code": "PRV-2026-0488",
    "parent_name": "ولي أمر",
    "parent_phone": "98316797",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1001,
    "name": "يوسف هاني",
    "student_code": "PRV-2026-0491",
    "parent_name": "ولي أمر",
    "parent_phone": "28300053",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1485,
    "name": "يوسف هاني",
    "student_code": "PRV-2026-00658",
    "parent_name": "الازهر هاني",
    "parent_phone": "99865173",
    "section_id": 26,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1030,
    "name": "آدم حاجبي",
    "student_code": "PRV-2026-0520",
    "parent_name": "جيلاني حاجبي",
    "parent_phone": "96750100",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1037,
    "name": "آدم حسيني",
    "student_code": "PRV-2026-0527",
    "parent_name": "ولي أمر",
    "parent_phone": "98335929",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1211,
    "name": "آزر عامري",
    "student_code": "PRV-2026-7E0PSN",
    "parent_name": "عصام عامري",
    "parent_phone": "97866422",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1210,
    "name": "أريس حمدوني",
    "student_code": "PRV-2026-EBFSP9",
    "parent_name": "جمال حمدوني",
    "parent_phone": "97922838",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1000,
    "name": "أسوة رابحي",
    "student_code": "PRV-2026-0490",
    "parent_name": "ولي أمر",
    "parent_phone": "98921609",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1023,
    "name": "أوس قدري",
    "student_code": "PRV-2026-0513",
    "parent_name": "عماد قدري",
    "parent_phone": "98680336",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1033,
    "name": "أيهم حمدوني",
    "student_code": "PRV-2026-0523",
    "parent_name": "توفيق حمدوني",
    "parent_phone": "53526121",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1005,
    "name": "إيلاف حمزة حامدي",
    "student_code": "PRV-2026-0495",
    "parent_name": "حمزة حامدي",
    "parent_phone": "98601166",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1015,
    "name": "اسيل صالحي",
    "student_code": "PRV-2026-0505",
    "parent_name": "المعز صالحي",
    "parent_phone": "50903604",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1224,
    "name": "الاء بكاري",
    "student_code": "PRV-2026-WQGS2Q",
    "parent_name": "نصرالدين",
    "parent_phone": "52482054",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1029,
    "name": "الياس ضية",
    "student_code": "PRV-2026-0519",
    "parent_name": "ولي أمر",
    "parent_phone": "50788215",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1038,
    "name": "تيم العيفي",
    "student_code": "PRV-2026-0528",
    "parent_name": "ولي أمر",
    "parent_phone": "98223525",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1225,
    "name": "جنان عجمي",
    "student_code": "PRV-2026-E3P4JF",
    "parent_name": "الهادي",
    "parent_phone": "96273141",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1025,
    "name": "دعاء بكاري",
    "student_code": "PRV-2026-0515",
    "parent_name": "معز بكاري",
    "parent_phone": "98814291",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1061,
    "name": "سجود ابراهمي",
    "student_code": "PRV-2026-0551",
    "parent_name": "توفيق ابراهمي",
    "parent_phone": "58444254",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1017,
    "name": "طه ياسين جدي",
    "student_code": "PRV-2026-0507",
    "parent_name": "ولي أمر",
    "parent_phone": "26441720",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1031,
    "name": "لجين بوعزيزي",
    "student_code": "PRV-2026-0521",
    "parent_name": "ولي أمر",
    "parent_phone": "22565037",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1212,
    "name": "مايا عيساوي",
    "student_code": "PRV-2026-T8VCAM",
    "parent_name": "الهاشمي عيساوي",
    "parent_phone": "21805337",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1022,
    "name": "محمد أمين أولاد علي",
    "student_code": "PRV-2026-0512",
    "parent_name": "فرج أولاد علي",
    "parent_phone": "23381725",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1014,
    "name": "محمد ضياء حامدي",
    "student_code": "PRV-2026-0504",
    "parent_name": "مروان حامدي",
    "parent_phone": "23982193",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 991,
    "name": "محمد مجد بوزيدي",
    "student_code": "PRV-2026-0481",
    "parent_name": "نور الدين بوزيدي",
    "parent_phone": "99401607",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1020,
    "name": "مريم غربي",
    "student_code": "PRV-2026-0510",
    "parent_name": "ولي أمر",
    "parent_phone": "58035248",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1051,
    "name": "مريم حمدوني",
    "student_code": "PRV-2026-0541",
    "parent_name": "عبد الرؤوف حمدوني",
    "parent_phone": "97917319",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1206,
    "name": "ندين علوي",
    "student_code": "PRV-2026-OEYSCV",
    "parent_name": "لطفي علوي",
    "parent_phone": "99295930",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1013,
    "name": "يحي لافي",
    "student_code": "PRV-2026-0503",
    "parent_name": "ولي أمر",
    "parent_phone": "96166138",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1012,
    "name": "يزيد عبد اللاوي",
    "student_code": "PRV-2026-0502",
    "parent_name": "ولي أمر",
    "parent_phone": "97788651",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 994,
    "name": "يقين خليفي",
    "student_code": "PRV-2026-0484",
    "parent_name": "حافظ خليفي",
    "parent_phone": "25700394",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1026,
    "name": "يقين منافقي",
    "student_code": "PRV-2026-0516",
    "parent_name": "عادل منافقي",
    "parent_phone": "98727603",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1027,
    "name": "يمنى نصيبي",
    "student_code": "PRV-2026-0517",
    "parent_name": "سامي نصيبي",
    "parent_phone": "56033356",
    "section_id": 27,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 996,
    "name": "آزر أولاد أحمد",
    "student_code": "PRV-2026-0486",
    "parent_name": "ولي أمر",
    "parent_phone": "22776862",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1209,
    "name": "أسيد سويسي",
    "student_code": "PRV-2026-LAAHNC",
    "parent_name": "محمد الصالح سويسي",
    "parent_phone": "40964526",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 995,
    "name": "أنس سعيدي",
    "student_code": "PRV-2026-0485",
    "parent_name": "ولي أمر",
    "parent_phone": "29710162",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1044,
    "name": "أنس الدائم",
    "student_code": "PRV-2026-0534",
    "parent_name": "ولي أمر",
    "parent_phone": "97916305",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1047,
    "name": "أنس بوضياف",
    "student_code": "PRV-2026-0537",
    "parent_name": "لطفي بوضياف",
    "parent_phone": "54157140",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1040,
    "name": "أيهم عيساوي",
    "student_code": "PRV-2026-0530",
    "parent_name": "سالم عيساوي",
    "parent_phone": "29227614",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1058,
    "name": "أيوب ضاوي",
    "student_code": "PRV-2026-0548",
    "parent_name": "وسام ضاوي",
    "parent_phone": "25113839",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1052,
    "name": "اسيل عيساوي",
    "student_code": "PRV-2026-0542",
    "parent_name": "جميل عيساوي",
    "parent_phone": "58060187",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1006,
    "name": "اياد قراوي",
    "student_code": "PRV-2026-0496",
    "parent_name": "ولي أمر",
    "parent_phone": "29441815",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1041,
    "name": "باديس قراوي",
    "student_code": "PRV-2026-0531",
    "parent_name": "قيس قراوي",
    "parent_phone": "58301065",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1207,
    "name": "تسنيم عكرمي",
    "student_code": "PRV-2026-QVVQ38",
    "parent_name": "نزار عكرمي",
    "parent_phone": "97804947",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1067,
    "name": "رناد اولاد سيدي علي",
    "student_code": "PRV-2026-0557",
    "parent_name": "عصام اولاد سيدي علي",
    "parent_phone": "24182113",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1057,
    "name": "زينب البرهومي",
    "student_code": "PRV-2026-0547",
    "parent_name": "سمير البرهومي",
    "parent_phone": "97788180",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1213,
    "name": "زينب غربي",
    "student_code": "PRV-2026-TEMXCP",
    "parent_name": "منير غربي",
    "parent_phone": "28485338",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1053,
    "name": "عمر صغروني",
    "student_code": "PRV-2026-0543",
    "parent_name": "ناجح صغروني",
    "parent_phone": "96333036",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1060,
    "name": "مؤيد حمدوني",
    "student_code": "PRV-2026-0550",
    "parent_name": "منصف حمدوني",
    "parent_phone": "55532013",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1221,
    "name": "محمد المهدي شابي",
    "student_code": "PRV-2026-5PGPRL",
    "parent_name": "محمد البشير شابي",
    "parent_phone": "97093393",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1048,
    "name": "محمد أنس العيفي",
    "student_code": "PRV-2026-0538",
    "parent_name": "ولي أمر",
    "parent_phone": "97407504",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1049,
    "name": "مريم غانمي",
    "student_code": "PRV-2026-0539",
    "parent_name": "ولي أمر",
    "parent_phone": "97926252",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1042,
    "name": "معاذ بريكي",
    "student_code": "PRV-2026-0532",
    "parent_name": "فوزي بريكي",
    "parent_phone": "27519601",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1043,
    "name": "نوران قمودي",
    "student_code": "PRV-2026-0533",
    "parent_name": "نور الدين قمودي",
    "parent_phone": "98982399",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1054,
    "name": "همام بياوي",
    "student_code": "PRV-2026-0544",
    "parent_name": "مجيب بياوي",
    "parent_phone": "55398646",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1675,
    "name": "هناء شابي",
    "student_code": "PRV-2026-XRIBSO",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1050,
    "name": "ياسين عزري",
    "student_code": "PRV-2026-0540",
    "parent_name": "ولي أمر",
    "parent_phone": "24390639",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1055,
    "name": "يقين عبدولي",
    "student_code": "PRV-2026-0545",
    "parent_name": "ولي أمر",
    "parent_phone": "97892335",
    "section_id": 28,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1076,
    "name": "آية حيدوري",
    "student_code": "PRV-2026-0566",
    "parent_name": "ضو حيدوري",
    "parent_phone": "98395163",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1003,
    "name": "أسيل العيفي",
    "student_code": "PRV-2026-0493",
    "parent_name": "ولي أمر",
    "parent_phone": "58820821",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1072,
    "name": "أسيل بوزيدي",
    "student_code": "PRV-2026-0562",
    "parent_name": "بلال بوزيدي",
    "parent_phone": "92352084",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1646,
    "name": "احمد خصخوصي",
    "student_code": "PRV-2026-OSSRRP",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1068,
    "name": "اية ظاهري",
    "student_code": "PRV-2026-0558",
    "parent_name": "رضى ظاهري",
    "parent_phone": "99262625",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1021,
    "name": "براء خضراوي",
    "student_code": "PRV-2026-0511",
    "parent_name": "رمزي خضراوي",
    "parent_phone": "98103616",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1643,
    "name": "براء عيساوي",
    "student_code": "PRV-2026-PRXI2Q",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 990,
    "name": "جوري قدري",
    "student_code": "PRV-2026-0480",
    "parent_name": "ولي أمر",
    "parent_phone": "98101699",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1028,
    "name": "دينا حاجي",
    "student_code": "PRV-2026-0518",
    "parent_name": "ولي أمر",
    "parent_phone": "50917740",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1083,
    "name": "رائد ظاهري",
    "student_code": "PRV-2026-0573",
    "parent_name": "ولي أمر",
    "parent_phone": "98417484",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1223,
    "name": "سلمى عثماني",
    "student_code": "PRV-2026-BZN4AO",
    "parent_name": "طارق",
    "parent_phone": "95822845",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1079,
    "name": "شهد حسيني",
    "student_code": "PRV-2026-0569",
    "parent_name": "ولي أمر",
    "parent_phone": "20054625",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1004,
    "name": "شيماء نايلي",
    "student_code": "PRV-2026-0494",
    "parent_name": "عبد الكريم نايلي",
    "parent_phone": "21087816",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1063,
    "name": "عائشة زريبي",
    "student_code": "PRV-2026-0553",
    "parent_name": "عامر زريبي",
    "parent_phone": "41565132",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1059,
    "name": "عمر هشام عباسي",
    "student_code": "PRV-2026-0549",
    "parent_name": "هشام عباسي",
    "parent_phone": "53854013",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1069,
    "name": "فاطمة الزهراء العيفي",
    "student_code": "PRV-2026-0559",
    "parent_name": "خالد العيفي",
    "parent_phone": "",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1066,
    "name": "لجين عبدولي",
    "student_code": "PRV-2026-0556",
    "parent_name": "حافظ عبدولي",
    "parent_phone": "54773192",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1086,
    "name": "محمد أمين قدري",
    "student_code": "PRV-2026-0577",
    "parent_name": "سعيد قدري",
    "parent_phone": "98680036",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1071,
    "name": "محمد أنس بوزيدي",
    "student_code": "PRV-2026-0561",
    "parent_name": "بلال بوزيدي",
    "parent_phone": "92352084",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1035,
    "name": "ميسم علوي",
    "student_code": "PRV-2026-0525",
    "parent_name": "ولي أمر",
    "parent_phone": "98233354",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1085,
    "name": "نبراس نصيبي",
    "student_code": "PRV-2026-0576",
    "parent_name": "كمال نصيبي",
    "parent_phone": "25138829",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1062,
    "name": "ولاء منافقي",
    "student_code": "PRV-2026-0552",
    "parent_name": "ابراهيم منافقي",
    "parent_phone": "58469589",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1011,
    "name": "ياسين برقوقي",
    "student_code": "PRV-2026-0501",
    "parent_name": "العوني برقوقي",
    "parent_phone": "99562580",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1084,
    "name": "يقين اولاد احمد",
    "student_code": "PRV-2026-0574",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 29,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1219,
    "name": "أريام بوعزيزي",
    "student_code": "PRV-2026-D5HPCD",
    "parent_name": "هندة بوعزيزي",
    "parent_phone": "50692542",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1070,
    "name": "ازر عافي",
    "student_code": "PRV-2026-0560",
    "parent_name": "صابر عافي",
    "parent_phone": "95825440",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1080,
    "name": "اسلام حمدوني",
    "student_code": "PRV-2026-0570",
    "parent_name": "ولي أمر",
    "parent_phone": "97091530",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1019,
    "name": "تقي علوي",
    "student_code": "PRV-2026-0509",
    "parent_name": "انور علوي",
    "parent_phone": "40411135",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1218,
    "name": "حلا عجمي",
    "student_code": "PRV-2026-JAPJEN",
    "parent_name": "عبد القادر عجمي",
    "parent_phone": "97011144",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1636,
    "name": "رتاج مثلوثي",
    "student_code": "PRV-2026-RLOHQW",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 993,
    "name": "رنيم سويسي",
    "student_code": "PRV-2026-0483",
    "parent_name": "قيس سويسي",
    "parent_phone": "99314481",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1034,
    "name": "ريام الصغير",
    "student_code": "PRV-2026-0524",
    "parent_name": "زياد الصغير",
    "parent_phone": "58041733",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1220,
    "name": "ريان نوري",
    "student_code": "PRV-2026-N9YL62",
    "parent_name": "رضوان نوري",
    "parent_phone": "97096194",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1081,
    "name": "ريماس حامدي",
    "student_code": "PRV-2026-0571",
    "parent_name": "عفيف حامدي",
    "parent_phone": "98913466",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1039,
    "name": "ساجدة عمري",
    "student_code": "PRV-2026-0529",
    "parent_name": "ولي أمر",
    "parent_phone": "29056836",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1046,
    "name": "سارة عمري",
    "student_code": "PRV-2026-0536",
    "parent_name": "صالح عمري",
    "parent_phone": "29596970",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1215,
    "name": "سارة طاهر عمري",
    "student_code": "PRV-2026-IYK5K0",
    "parent_name": "طاهر عمري",
    "parent_phone": "97484366",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1205,
    "name": "طه بوزيدي",
    "student_code": "PRV-2026-ZMKLVL",
    "parent_name": "عبد السلام بوزيدي",
    "parent_phone": "22407207",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1216,
    "name": "طه حمايدية",
    "student_code": "PRV-2026-LHCWEI",
    "parent_name": "محجوب حمايدية",
    "parent_phone": "23745723",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1065,
    "name": "كوثر قدري",
    "student_code": "PRV-2026-0555",
    "parent_name": "جميل قدري",
    "parent_phone": "98963923",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1217,
    "name": "لينا عيساوي",
    "student_code": "PRV-2026-FCLJUV",
    "parent_name": "بلقاسم عيساوي",
    "parent_phone": "53750192",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1036,
    "name": "محمد زكرياء رابحي",
    "student_code": "PRV-2026-0526",
    "parent_name": "هدا رابحي",
    "parent_phone": "51325206",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1016,
    "name": "ميار منصوري",
    "student_code": "PRV-2026-0506",
    "parent_name": "بلال منصوري",
    "parent_phone": "97867469",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1222,
    "name": "نوران شابي",
    "student_code": "PRV-2026-4C5HL2",
    "parent_name": "الطيب شابي",
    "parent_phone": "55567768",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1078,
    "name": "هارون يوسفي",
    "student_code": "PRV-2026-0568",
    "parent_name": "بسام يوسفي",
    "parent_phone": "98432937",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1073,
    "name": "يحيى حمدوني",
    "student_code": "PRV-2026-0563",
    "parent_name": "محمد الصالح حمدوني",
    "parent_phone": "55296000",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1075,
    "name": "يوسف زايدي",
    "student_code": "PRV-2026-0565",
    "parent_name": "ولي أمر",
    "parent_phone": "22286504",
    "section_id": 30,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1642,
    "name": "أحمد نصري",
    "student_code": "PRV-2026-QFJ5BE",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1673,
    "name": "أحمد جلالي",
    "student_code": "PRV-2026-G7YCOQ",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1234,
    "name": "أيوب مصباحي",
    "student_code": "PRV-2026-DFPXU8",
    "parent_name": "يسين مصباحي",
    "parent_phone": "97971858",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1624,
    "name": "براء الدزيري",
    "student_code": "PRV-2026-0953",
    "parent_name": "مروان الدزيري",
    "parent_phone": "96627799",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1603,
    "name": "ريناد العيفي",
    "student_code": "PRV-2026-00776",
    "parent_name": "بلال العيفي",
    "parent_phone": "25000329",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1235,
    "name": "زيد جلالي",
    "student_code": "PRV-2026-SVMP5U",
    "parent_name": "أيوب جلالي",
    "parent_phone": "29315390",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1227,
    "name": "ساجد مصباحي",
    "student_code": "PRV-2026-KBMEOQ",
    "parent_name": "الحبيب مصباحي",
    "parent_phone": "97559067",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1230,
    "name": "عبد الرحمان شلباوي",
    "student_code": "PRV-2026-X0WDWA",
    "parent_name": "ابراهيم شلباوي",
    "parent_phone": "20461800",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1236,
    "name": "مؤمن بوعزيزي",
    "student_code": "PRV-2026-ACMDWE",
    "parent_name": "بلال بوعزيزي",
    "parent_phone": "29289240",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1671,
    "name": "مرام نصيري",
    "student_code": "PRV-2026-2U1D3V",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1670,
    "name": "نور هاني",
    "student_code": "PRV-2026-SWAC2U",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1233,
    "name": "هديل ابراهمي",
    "student_code": "PRV-2026-DZKXIJ",
    "parent_name": "رمزي ابراهمي",
    "parent_phone": "51276723",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1229,
    "name": "يحيى شعيبي",
    "student_code": "PRV-2026-UODUIN",
    "parent_name": "سامي شعيبي",
    "parent_phone": "24736628",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1238,
    "name": "يمان حجلاوي",
    "student_code": "PRV-2026-Y4THRQ",
    "parent_name": "ماهر حجلاوي",
    "parent_phone": "98244574",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1596,
    "name": "يوسف عاشوري",
    "student_code": "PRV-2026-00769",
    "parent_name": "بسام عاشوري",
    "parent_phone": "28344122",
    "section_id": 40,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1641,
    "name": "أحمد نصري",
    "student_code": "PRV-2026-HDW1PQ",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1604,
    "name": "أيات شعيبي",
    "student_code": "PRV-2026-00777",
    "parent_name": "بلال شعيبي",
    "parent_phone": "24467466",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1619,
    "name": "أيان نصيبي",
    "student_code": "PRV-2026-0948",
    "parent_name": "منير نصيبي",
    "parent_phone": "27003251",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1507,
    "name": "أيان عباسي",
    "student_code": "PRV-2026-00680",
    "parent_name": "طلال عباسي",
    "parent_phone": "27099331",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1248,
    "name": "اسيل جلالي",
    "student_code": "PRV-2026-MUD18H",
    "parent_name": "علي جلالي",
    "parent_phone": "41683995",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1226,
    "name": "المهدي ايان مناصري",
    "student_code": "PRV-2026-XK8RQO",
    "parent_name": "خالد مناصري",
    "parent_phone": "26730194",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1660,
    "name": "امان الله قيزاني",
    "student_code": "PRV-2026-8D8H6M",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1243,
    "name": "اواب حامدي",
    "student_code": "PRV-2026-C9NZTY",
    "parent_name": "مروان حامدي",
    "parent_phone": "23982193",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1644,
    "name": "ايلين بوزيدي",
    "student_code": "PRV-2026-JA73XR",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1620,
    "name": "جاد أولاد أحمد بن علي",
    "student_code": "PRV-2026-0949",
    "parent_name": "خالد اولاد احمد بن علي",
    "parent_phone": "98341035",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1232,
    "name": "ريحان يوسفي",
    "student_code": "PRV-2026-RWLGVH",
    "parent_name": "علي يوسفي",
    "parent_phone": "27215494",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1296,
    "name": "ريحان شعيبي",
    "student_code": "PRV-2026-55KJMB",
    "parent_name": "عبد السلام شعيبي",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1241,
    "name": "زيد بالحاج علي",
    "student_code": "PRV-2026-5LCEIS",
    "parent_name": "فارس بالحاج علي",
    "parent_phone": "22392646",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1242,
    "name": "زينب بالحاج علي",
    "student_code": "PRV-2026-ODJ2L6",
    "parent_name": "فارس بالحاج علي",
    "parent_phone": "22392646",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1634,
    "name": "شهد طاهري",
    "student_code": "PRV-2026-29P8PJ",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1600,
    "name": "ليان ضاهري",
    "student_code": "PRV-2026-00773",
    "parent_name": "جمال الدين ضاهري",
    "parent_phone": "97704996",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1657,
    "name": "ليان عيساوي",
    "student_code": "PRV-2026-GNNFKF",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1640,
    "name": "منصور حمدوني",
    "student_code": "PRV-2026-CD0PUU",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1621,
    "name": "يوسف قدري",
    "student_code": "PRV-2026-0950",
    "parent_name": "النفطي قدري",
    "parent_phone": "22950653",
    "section_id": 42,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1602,
    "name": "أمير عاشوري",
    "student_code": "PRV-2026-00775",
    "parent_name": "أمير",
    "parent_phone": "29194584",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1605,
    "name": "أية عبدولي",
    "student_code": "PRV-2026-00778",
    "parent_name": "عادل عبدولي",
    "parent_phone": "93794937",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1628,
    "name": "ايات شعيبي",
    "student_code": "PRV-2026-0956",
    "parent_name": "منير شعيبي",
    "parent_phone": "50790688",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1231,
    "name": "ايلين غربي",
    "student_code": "PRV-2026-W45TWP",
    "parent_name": "باسم غربي",
    "parent_phone": "97924444",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1239,
    "name": "بيان شلباوي",
    "student_code": "PRV-2026-OBBSOD",
    "parent_name": "إبراهيم شلباوي",
    "parent_phone": "20461800",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1247,
    "name": "جاد حمدي",
    "student_code": "PRV-2026-QIP3LQ",
    "parent_name": "ماهر حمدي",
    "parent_phone": "23968502",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1245,
    "name": "جوري عاشوري",
    "student_code": "PRV-2026-YJWI1N",
    "parent_name": "بسام عاشوري",
    "parent_phone": "28344122",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1639,
    "name": "جوري صالحي",
    "student_code": "PRV-2026-ZRK1ZI",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1635,
    "name": "رزان رابحي",
    "student_code": "PRV-2026-HGFEDY",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1228,
    "name": "ريحان شعيبي",
    "student_code": "PRV-2026-6HGB0Z",
    "parent_name": "سامي شعيبي",
    "parent_phone": "24736628",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1617,
    "name": "عبد البارئ عليمي",
    "student_code": "PRV-2026-0946",
    "parent_name": "عادل عليمي",
    "parent_phone": "24373059",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1246,
    "name": "فهد قدري",
    "student_code": "PRV-2026-WXAJB1",
    "parent_name": "عماد قدري",
    "parent_phone": "95839077",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1244,
    "name": "مؤمن متهني",
    "student_code": "PRV-2026-MGLQUK",
    "parent_name": "تت",
    "parent_phone": "",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1599,
    "name": "محمد مؤمن متهني",
    "student_code": "PRV-2026-00772",
    "parent_name": "علي متهني",
    "parent_phone": "55324030",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1516,
    "name": "محمد الصغير",
    "student_code": "PRV-2026-00689",
    "parent_name": "محرز الصغير",
    "parent_phone": "29200998",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1667,
    "name": "محمد كدوسي",
    "student_code": "PRV-2026-SLJSIS",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1237,
    "name": "مريم حاجبي",
    "student_code": "PRV-2026-FDIWCT",
    "parent_name": "بلال حاجبي",
    "parent_phone": "50076526",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1240,
    "name": "يسري علوي",
    "student_code": "PRV-2026-ZVJ6DQ",
    "parent_name": "صابر علوي",
    "parent_phone": "97985653",
    "section_id": 43,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1249,
    "name": "أسيل حجلاوي",
    "student_code": "PRV-2026-NXK6XM",
    "parent_name": "مراد حجلاوي",
    "parent_phone": "29147422",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1262,
    "name": "أمان بكاري",
    "student_code": "PRV-2026-THIJIJ",
    "parent_name": "مكرم بكاري",
    "parent_phone": "21993596",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1275,
    "name": "أمير دالي",
    "student_code": "PRV-2026-EZOJKX",
    "parent_name": "عبد السلام دالي",
    "parent_phone": "25047060",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1281,
    "name": "أنس نصيري",
    "student_code": "PRV-2026-GNVOHQ",
    "parent_name": "كريم نصيري",
    "parent_phone": "93645699",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1270,
    "name": "اديب كداشي",
    "student_code": "PRV-2026-0DF8D9",
    "parent_name": "مجدي كداشي",
    "parent_phone": "20556726",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1656,
    "name": "بدر علياني",
    "student_code": "PRV-2026-YEA9DT",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1618,
    "name": "جاد عبدولي",
    "student_code": "PRV-2026-0947",
    "parent_name": "غسان عبدولي",
    "parent_phone": "40174790",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1653,
    "name": "جود عبدولي",
    "student_code": "PRV-2026-JJGFTF",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1257,
    "name": "جوري صغروني",
    "student_code": "PRV-2026-7CYH3R",
    "parent_name": "عبد الحفيظ صغروني",
    "parent_phone": "97352171",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1659,
    "name": "ساجد قيزاني",
    "student_code": "PRV-2026-AXSDPW",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1261,
    "name": "غزل قمودي",
    "student_code": "PRV-2026-WFGJNH",
    "parent_name": "عاطف قمودي",
    "parent_phone": "50469731",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1555,
    "name": "فرح هاني",
    "student_code": "PRV-2026-00728",
    "parent_name": "حسان هاني",
    "parent_phone": "51121209",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1598,
    "name": "لجين بوعزيزي",
    "student_code": "PRV-2026-00771",
    "parent_name": "ايراهيم بوعزيزي",
    "parent_phone": "26176646",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1251,
    "name": "لينا قرجة",
    "student_code": "PRV-2026-HLPVHA",
    "parent_name": "يسري",
    "parent_phone": "98100260",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1283,
    "name": "محمد طيب همامي",
    "student_code": "PRV-2026-AZLO5Z",
    "parent_name": "وجدي همامي",
    "parent_phone": "58053593",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1254,
    "name": "مرام قدري",
    "student_code": "PRV-2026-IEYO7G",
    "parent_name": "عادل قدري",
    "parent_phone": "20130300",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1663,
    "name": "ميسان أحمدي",
    "student_code": "PRV-2026-HKXKIL",
    "parent_name": "وليد أحمدي",
    "parent_phone": "52915814",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1633,
    "name": "يحيى قدري",
    "student_code": "PRV-2026-LVKFRV",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1638,
    "name": "يزيد شابي",
    "student_code": "PRV-2026-XNBTWH",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1277,
    "name": "يسرى غربي",
    "student_code": "PRV-2026-WGZO6N",
    "parent_name": "سحر غربي",
    "parent_phone": "97786137",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1267,
    "name": "يوسف بياوي",
    "student_code": "PRV-2026-KOOG58",
    "parent_name": "علي بياوي",
    "parent_phone": "23860837",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1289,
    "name": "يوسف شهبي",
    "student_code": "PRV-2026-KSENM0",
    "parent_name": "أحلام نصيبي",
    "parent_phone": "98190854",
    "section_id": 46,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1668,
    "name": "أزاد جلالي",
    "student_code": "PRV-2026-SPWOWF",
    "parent_name": "ولي أمر",
    "parent_phone": "",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1273,
    "name": "أزر علوي",
    "student_code": "PRV-2026-1DMTUG",
    "parent_name": "الصادق علوي",
    "parent_phone": "55725714",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1269,
    "name": "أسيل شعيبي",
    "student_code": "PRV-2026-PXP1YE",
    "parent_name": "زياد شعيبي",
    "parent_phone": "97788663",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1274,
    "name": "أوس علوي",
    "student_code": "PRV-2026-C3GGRK",
    "parent_name": "الصادق علوي",
    "parent_phone": "55725714",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1271,
    "name": "إياد إبراهمي",
    "student_code": "PRV-2026-SRXYAB",
    "parent_name": "رمزي ابراهمي",
    "parent_phone": "51276723",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1285,
    "name": "احمد حسيني",
    "student_code": "PRV-2026-Y0GQPO",
    "parent_name": "واصل حسيني",
    "parent_phone": "99922509",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1266,
    "name": "جود الطيب",
    "student_code": "PRV-2026-BKT8TP",
    "parent_name": "العروسي الطيب",
    "parent_phone": "97018746",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1526,
    "name": "ركان جلالي",
    "student_code": "PRV-2026-00699",
    "parent_name": "صالح جلالي",
    "parent_phone": "",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1280,
    "name": "روميساء حجلاوي",
    "student_code": "PRV-2026-TYEBRD",
    "parent_name": "محمد الصالح حجلاوي",
    "parent_phone": "97254409",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1256,
    "name": "زيد شيحاوي",
    "student_code": "PRV-2026-8PTDX7",
    "parent_name": "معز شيحاوي",
    "parent_phone": "99935557",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1255,
    "name": "ساجد رابحي",
    "student_code": "PRV-2026-Y2RUZV",
    "parent_name": "الطيب رابحي",
    "parent_phone": "98104200",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1601,
    "name": "شفاء جلالي",
    "student_code": "PRV-2026-00774",
    "parent_name": "سامي جلالي",
    "parent_phone": "29607085",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1272,
    "name": "لينا عزعوزي",
    "student_code": "PRV-2026-PYH2IA",
    "parent_name": "عصام عزعوزي",
    "parent_phone": "29571219",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1286,
    "name": "لينا غربي",
    "student_code": "PRV-2026-FI2PEG",
    "parent_name": "غيث غربي",
    "parent_phone": "26053678",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1250,
    "name": "محمد سلمان بوعزيزي",
    "student_code": "PRV-2026-HMFDEX",
    "parent_name": "حسام بوعزيزي",
    "parent_phone": "27916444",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1287,
    "name": "محمد طه حمدي",
    "student_code": "PRV-2026-3Z0WUA",
    "parent_name": "ماهر حمدي",
    "parent_phone": "23968502",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1625,
    "name": "ميار جلالي",
    "student_code": "PRV-2026-0954",
    "parent_name": "هيثم جلالي",
    "parent_phone": "29024417",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1276,
    "name": "يحي ابراهمي",
    "student_code": "PRV-2026-SR3UGE",
    "parent_name": "توفيق ابراهمي",
    "parent_phone": "58444254",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1597,
    "name": "يوسف صالحي",
    "student_code": "PRV-2026-00770",
    "parent_name": "جلال صالحي",
    "parent_phone": "24090177",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1611,
    "name": "يوسف فرحات",
    "student_code": "PRV-2026-0940",
    "parent_name": "محمد نجيب فرحات",
    "parent_phone": "55904312",
    "section_id": 44,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1253,
    "name": "أركان نصري",
    "student_code": "PRV-2026-77TYUK",
    "parent_name": "أكرم نصري",
    "parent_phone": "98465112",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1264,
    "name": "ألاء عبدولي",
    "student_code": "PRV-2026-EHF2RE",
    "parent_name": "عبد الباسط عبدولي",
    "parent_phone": "29359443",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1258,
    "name": "إلين ظاهري",
    "student_code": "PRV-2026-J4KHLO",
    "parent_name": "كمال ظاهري",
    "parent_phone": "95920204",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1614,
    "name": "إلين بوعزيزي",
    "student_code": "PRV-2026-0943",
    "parent_name": "بسام بوعزيزي",
    "parent_phone": "52639438",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1613,
    "name": "اسر بوعزيزي",
    "student_code": "PRV-2026-0942",
    "parent_name": "وائل بوعزيزي",
    "parent_phone": "21423711",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1288,
    "name": "الاف عثموني",
    "student_code": "PRV-2026-XJ7NFE",
    "parent_name": "محسن عثموني",
    "parent_phone": "95013170",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1278,
    "name": "ايلان عبدولي",
    "student_code": "PRV-2026-AU7PC9",
    "parent_name": "كريم عبدولي",
    "parent_phone": "98221796",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1252,
    "name": "بروج مناصري مناصري",
    "student_code": "PRV-2026-ILHZCI",
    "parent_name": "خالد مناصري",
    "parent_phone": "26730194",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1284,
    "name": "بية خليفي",
    "student_code": "PRV-2026-YAXATL",
    "parent_name": "بلال خليفي",
    "parent_phone": "28508531",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1279,
    "name": "تيجان عبدولي",
    "student_code": "PRV-2026-XIFSQO",
    "parent_name": "شكري عبدولي",
    "parent_phone": "98283988",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1259,
    "name": "ريمان بدري",
    "student_code": "PRV-2026-TO5VXY",
    "parent_name": "راضي بدري",
    "parent_phone": "29640894",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1263,
    "name": "زكرياء العكشي",
    "student_code": "PRV-2026-KHWSYN",
    "parent_name": "قصي العكشي",
    "parent_phone": "95870758",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1265,
    "name": "فرح احميدي",
    "student_code": "PRV-2026-WTEFSU",
    "parent_name": "فهيم أحميدي",
    "parent_phone": "28669691",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1268,
    "name": "ليليان يوسفي",
    "student_code": "PRV-2026-GT9HAG",
    "parent_name": "بسام يوسفي",
    "parent_phone": "98432937",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1542,
    "name": "لينا عزري",
    "student_code": "PRV-2026-00715",
    "parent_name": "ايناس عكريمي",
    "parent_phone": "99460934",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1523,
    "name": "معتز جلالي",
    "student_code": "PRV-2026-00696",
    "parent_name": "عبد القادر جلالي",
    "parent_phone": "97243985",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1282,
    "name": "ميرال مصباحي",
    "student_code": "PRV-2026-ZZ9ILQ",
    "parent_name": "يسين مصباحي",
    "parent_phone": "97971858",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1612,
    "name": "نبيل بوزيدي",
    "student_code": "PRV-2026-0941",
    "parent_name": "سامي بوزيدي",
    "parent_phone": "24593160",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1260,
    "name": "وتين خلف",
    "student_code": "PRV-2026-UTRVRO",
    "parent_name": "نضال خلف",
    "parent_phone": "92782810",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  },
  {
    "id": 1622,
    "name": "يازيد قدري",
    "student_code": "PRV-2026-0951",
    "parent_name": "النفطي قدري",
    "parent_phone": "22950653",
    "section_id": 45,
    "academic_year": "2026-2027",
    "is_archived": false
  }
],
  resources: [
    { id: 1, section_id: 1, title: 'كراس الخط وقواعد الإملاء (السنة الأولى)', file_path: '/resources/calligraphy_l1.pdf', file_name: 'calligraphy_l1.pdf', created_by: 'نادية كدوسي', created_at: '2026-10-15' },
    { id: 2, section_id: 11, title: 'ملخص دروس الهندسة والحساب (السنة الثالثة)', file_path: '/resources/math_l3.pdf', file_name: 'math_l3.pdf', created_by: 'احلام زعفوري', created_at: '2026-10-20' },
  ],
  exercises: [
    { id: 1, section_id: 1, teacher_id: 18, title: 'تطبيقات الإيقاظ العلمي — الكائنات الحية', subject: 'إيقاظ علمي', description: 'إنجاز التمارين المرفقة الخاصة بدرس تصنيف الحيوانات الأليفة', attachment: 'biology_ex1.pdf', due_date: '2026-11-08', status: 'approved', created_at: '2026-11-01' },
    { id: 2, section_id: 21, teacher_id: 6, title: 'فرض مراقبة في مادة الرياضيات — الثلاثي الأول', subject: 'رياضيات', description: 'تمارين الحساب الذهني والعمليات الحسابية الأساسية', attachment: 'math_test1.pdf', due_date: '2026-11-10', status: 'approved', created_at: '2026-11-01' },
  ],
  transfers: [
    { id: 1, student_id: 860, student_name: 'محمد أنس نصيبي', from_section: 21, from_section_name: 'السنة الخامسة - أ', to_section: 22, to_section_name: 'السنة الخامسة - ب', created_by: 'مدير النظام', created_at: '2026-10-28 09:30' },
  ],
};

class PwaDatabaseService {
  private data: PwaDbData;

  constructor() {
    this.data = this.load();
  }

  private load(): PwaDbData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Array.isArray(parsed.sections) &&
          parsed.sections.length >= 39 &&
          Array.isArray(parsed.teachers) &&
          parsed.teachers.length >= 60 &&
          Array.isArray(parsed.students)
        ) {
          return parsed;
        }
      }
    } catch {
      // storage unavailable or invalid
    }
    this.save(DEFAULT_SEEDS);
    return JSON.parse(JSON.stringify(DEFAULT_SEEDS));
  }

  private save(data: PwaDbData): void {
    this.data = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent('providence:pwadb_updated'));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }

  // ── SECTIONS (الأقسام) ──
  async getSections(): Promise<PwaSection[]> {
    return [...this.data.sections];
  }

  async getSectionById(id: number): Promise<PwaSection | null> {
    return this.data.sections.find((s) => s.id === id) || null;
  }

  async addSection(input: Omit<PwaSection, 'id' | 'academic_year'>): Promise<PwaSection> {
    const nextId = this.data.sections.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    const newSection: PwaSection = {
      id: nextId,
      name: input.name.trim(),
      level: input.level.trim(),
      academic_year: ACTIVE_YEAR,
    };
    this.save({
      ...this.data,
      sections: [...this.data.sections, newSection],
    });
    return newSection;
  }

  async updateSection(id: number, updates: Partial<Omit<PwaSection, 'id'>>): Promise<PwaSection> {
    const sections = this.data.sections.map((s) => {
      if (s.id === id) {
        return { ...s, ...updates };
      }
      return s;
    });
    this.save({ ...this.data, sections });
    return sections.find((s) => s.id === id)!;
  }

  async deleteSection(id: number): Promise<void> {
    const sections = this.data.sections.filter((s) => s.id !== id);
    this.save({ ...this.data, sections });
  }

  // ── TEACHERS (المعلمون) ──
  async getTeachers(): Promise<PwaTeacher[]> {
    return [...this.data.teachers];
  }

  async addTeacher(input: Omit<PwaTeacher, 'id'>): Promise<PwaTeacher> {
    const nextId = this.data.teachers.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const newTeacher: PwaTeacher = {
      id: nextId,
      name: input.name.trim(),
      phone: input.phone.trim(),
      subject: input.subject.trim(),
      section_id: Number(input.section_id),
    };
    this.save({
      ...this.data,
      teachers: [...this.data.teachers, newTeacher],
    });
    return newTeacher;
  }

  async updateTeacher(id: number, updates: Partial<Omit<PwaTeacher, 'id'>>): Promise<PwaTeacher> {
    const teachers = this.data.teachers.map((t) => {
      if (t.id === id) {
        return { ...t, ...updates };
      }
      return t;
    });
    this.save({ ...this.data, teachers });
    return teachers.find((t) => t.id === id)!;
  }

  async deleteTeacher(id: number): Promise<void> {
    const teachers = this.data.teachers.filter((t) => t.id !== id);
    this.save({ ...this.data, teachers });
  }

  // ── STUDENTS (التلاميذ) ──
  async getStudents(filters?: { section_id?: number; search?: string; includeArchived?: boolean }): Promise<PwaStudent[]> {
    let list = this.data.students;
    if (!filters?.includeArchived) {
      list = list.filter((s) => !s.is_archived);
    }
    if (filters?.section_id) {
      list = list.filter((s) => s.section_id === filters.section_id);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.student_code && s.student_code.toLowerCase().includes(q)) ||
          (s.parent_phone && s.parent_phone.includes(q))
      );
    }
    return list;
  }

  async getStudentById(id: number): Promise<PwaStudent | null> {
    return this.data.students.find((s) => s.id === id) || null;
  }

  async getStudentsByParentPhone(phone: string): Promise<PwaStudent[]> {
    const normalized = phone.replace(/\D/g, '');
    return this.data.students.filter(
      (s) => !s.is_archived && s.parent_phone && s.parent_phone.replace(/\D/g, '').includes(normalized)
    );
  }

  async addStudent(input: Omit<PwaStudent, 'id' | 'academic_year' | 'is_archived'>): Promise<PwaStudent> {
    const nextId = this.data.students.reduce((max, s) => Math.max(max, s.id), 0) + 1;
    const newStudent: PwaStudent = {
      id: nextId,
      name: input.name.trim(),
      student_code: input.student_code?.trim() || `PRV-2026-${String(nextId).padStart(3, '0')}`,
      parent_name: input.parent_name?.trim() || 'ولي أمر',
      parent_phone: input.parent_phone?.trim() || '',
      section_id: Number(input.section_id),
      academic_year: ACTIVE_YEAR,
      is_archived: false,
    };
    this.save({
      ...this.data,
      students: [...this.data.students, newStudent],
    });
    return newStudent;
  }

  async transferStudent(studentId: number, toSectionId: number, authorName: string = 'الإدارة'): Promise<PwaTransfer> {
    const student = this.data.students.find((s) => s.id === studentId);
    if (!student) throw new Error('التلميذ غير موجود');

    const fromSection = this.data.sections.find((s) => s.id === student.section_id);
    const toSection = this.data.sections.find((s) => s.id === toSectionId);
    if (!toSection) throw new Error('القسم الوجهة غير موجود');

    const nextTransferId = this.data.transfers.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const transferRecord: PwaTransfer = {
      id: nextTransferId,
      student_id: studentId,
      student_name: student.name,
      from_section: student.section_id,
      from_section_name: fromSection ? `${fromSection.level} - ${fromSection.name}` : 'غير محدد',
      to_section: toSectionId,
      to_section_name: `${toSection.level} - ${toSection.name}`,
      created_by: authorName,
      created_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    const updatedStudents = this.data.students.map((s) => {
      if (s.id === studentId) {
        return { ...s, section_id: toSectionId };
      }
      return s;
    });

    this.save({
      ...this.data,
      students: updatedStudents,
      transfers: [transferRecord, ...this.data.transfers],
    });

    return transferRecord;
  }

  async updateStudent(id: number, updates: Partial<Omit<PwaStudent, 'id'>>): Promise<PwaStudent> {
    const students = this.data.students.map((s) => {
      if (s.id === id) {
        return { ...s, ...updates };
      }
      return s;
    });
    this.save({ ...this.data, students });
    return students.find((s) => s.id === id)!;
  }

  async archiveStudent(studentId: number): Promise<void> {
    const students = this.data.students.map((s) => {
      if (s.id === studentId) {
        return { ...s, is_archived: true };
      }
      return s;
    });
    this.save({ ...this.data, students });
  }

  async restoreStudent(studentId: number): Promise<void> {
    const students = this.data.students.map((s) => {
      if (s.id === studentId) {
        return { ...s, is_archived: false };
      }
      return s;
    });
    this.save({ ...this.data, students });
  }

  async deleteStudent(studentId: number): Promise<void> {
    const students = this.data.students.filter((s) => s.id !== studentId);
    this.save({ ...this.data, students });
  }

  // ── RESOURCES (الموارد) ──
  async getResources(sectionId?: number): Promise<PwaResource[]> {
    if (sectionId) {
      return this.data.resources.filter((r) => r.section_id === sectionId);
    }
    return [...this.data.resources];
  }

  async addResource(input: Omit<PwaResource, 'id' | 'created_at'>): Promise<PwaResource> {
    const nextId = this.data.resources.reduce((max, r) => Math.max(max, r.id), 0) + 1;
    const newRes: PwaResource = {
      id: nextId,
      section_id: Number(input.section_id),
      title: input.title.trim(),
      file_path: input.file_path || '/resources/document.pdf',
      file_name: input.file_name || input.title,
      created_by: input.created_by || 'المعلم',
      created_at: new Date().toISOString().slice(0, 10),
    };
    this.save({
      ...this.data,
      resources: [newRes, ...this.data.resources],
    });
    return newRes;
  }

  async deleteResource(id: number): Promise<void> {
    const resources = this.data.resources.filter((r) => r.id !== id);
    this.save({ ...this.data, resources });
  }

  // ── EXERCISES (التمارين) ──
  async getExercises(sectionId?: number, teacherId?: number): Promise<PwaExercise[]> {
    let list = this.data.exercises;
    if (sectionId) {
      list = list.filter((e) => e.section_id === sectionId);
    }
    if (teacherId) {
      list = list.filter((e) => e.teacher_id === teacherId);
    }
    return list;
  }

  async addExercise(input: Omit<PwaExercise, 'id' | 'status' | 'created_at'>): Promise<PwaExercise> {
    const nextId = this.data.exercises.reduce((max, e) => Math.max(max, e.id), 0) + 1;
    const newEx: PwaExercise = {
      id: nextId,
      section_id: Number(input.section_id),
      teacher_id: Number(input.teacher_id || 1),
      title: input.title.trim(),
      subject: input.subject || 'مادة تعليمية',
      description: input.description?.trim() || '',
      attachment: input.attachment || '',
      due_date: input.due_date,
      status: 'approved',
      created_at: new Date().toISOString().slice(0, 10),
    };
    this.save({
      ...this.data,
      exercises: [newEx, ...this.data.exercises],
    });
    return newEx;
  }

  async updateExerciseStatus(id: number, status: 'approved' | 'rejected' | 'pending'): Promise<void> {
    const exercises = this.data.exercises.map((e) => (e.id === id ? { ...e, status } : e));
    this.save({ ...this.data, exercises });
  }

  async deleteExercise(id: number): Promise<void> {
    const exercises = this.data.exercises.filter((e) => e.id !== id);
    this.save({ ...this.data, exercises });
  }

  // ── TRANSFERS (النقل) ──
  async getTransfers(): Promise<PwaTransfer[]> {
    return [...this.data.transfers];
  }

  // ── RESET & BACKUP ──
  resetToDefaults(): void {
    this.save(JSON.parse(JSON.stringify(DEFAULT_SEEDS)));
  }

  exportAll(): string {
    return JSON.stringify(this.data, null, 2);
  }

  importAll(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && Array.isArray(parsed.sections)) {
        this.save(parsed);
        return true;
      }
    } catch {
      // invalid json
    }
    return false;
  }
}

export const pwaDb = new PwaDatabaseService();
export default pwaDb;
