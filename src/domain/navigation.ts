export type Phase1SectionId =
  | 'home'
  | 'plan'
  | 'subjects'
  | 'tasks'
  | 'calendar'
  | 'settings';

export interface SectionDefinition {
  id: Phase1SectionId;
  label: string;
  description: string;
  plannedTaskLabel: string;
}

export const PHASE1_SECTIONS: readonly SectionDefinition[] = [
  {
    id: 'home',
    label: 'الرئيسية',
    description: 'ملخص اليوم، المهمة الحالية، المهام الأساسية المتبقية، تقدم اليوم، الخطة الأسبوعية، والتراكمات.',
    plannedTaskLabel: 'المهمة 9أ',
  },
  {
    id: 'plan',
    label: 'الخطة الدراسية',
    description: 'الخطة الأسبوعية المرنة (من السبت إلى الجمعة) واقتراحات إعادة الجدولة.',
    plannedTaskLabel: 'المهمة 9ج',
  },
  {
    id: 'subjects',
    label: 'المواد والدروس',
    description: 'إدارة المواد الدراسية والفصول والوحدات والدروس وجدول الحصص الأسبوعي المتكرر.',
    plannedTaskLabel: 'المهمتان 5 و6',
  },
  {
    id: 'tasks',
    label: 'المهام',
    description: 'المهام والواجبات والامتحانات ومتابعة الإنجاز والفهم وفق حالات الدرس السبع.',
    plannedTaskLabel: 'المهمة 7',
  },
  {
    id: 'calendar',
    label: 'التقويم',
    description: 'عرض أسبوعي وشهري للدروس المتكررة والاستثناءات والمهام بتوقيت القاهرة.',
    plannedTaskLabel: 'المهمة 9ج',
  },
  {
    id: 'settings',
    label: 'الإعدادات',
    description: 'الملف الدراسي، حالة التخزين المحلي الدائم، والنسخ الاحتياطي JSON.',
    plannedTaskLabel: 'المهمتان 4 و10',
  },
] as const;

export function getSectionMeta(id: Phase1SectionId): SectionDefinition {
  return PHASE1_SECTIONS.find((section) => section.id === id) ?? PHASE1_SECTIONS[0];
}
