import {type LessonStatus} from '@/src/domain/curriculum';
import {AR_STRINGS} from '@/src/i18n/ar';

/**
 * ملف الثوابت الوحيد لأوزان وعَتبات محرك ترتيب الأولويات (المهمة 8أ).
 * مجموع الأوزان القصوى للعوامل السبعة = 100 نقطة:
 * 30 (قرب الامتحان) + 20 (التراكم والتأخير) + 15 (التأجيل المتكرر)
 * + 12 (أهمية الدرس) + 10 (الدروس السابقة) + 8 (تقدم المادة) + 5 (الهدف الأسبوعي) = 100.
 *
 * ملاحظة: أي امتحان غير مكتمل خلال 3 أيام أو أقل يسبق أي مهمة أخرى كقاعدة ثابتة
 * قبل المقارنة بالنقاط.
 */

/** مجموع النقاط الأقصى لمقياس الأولوية */
export const MAX_PRIORITY_SCORE = 100;

/** عدد الأيام التي يُعدّ فيها الامتحان عاجلًا (يسبق أي مهمة أخرى كقاعدة ثابتة) */
export const URGENT_EXAM_DAYS_THRESHOLD = 3;

/**
 * أقل فرق نقاط بين المهمة المقترحة الأصلية والمهمة المختارة يدويًا لإظهار
 * تنبيه «اختيار مهمة أقل أولوية» عند التبديل المؤقت للجلسة.
 * (يظهر التنبيه أيضًا تلقائيًا إذا كانت المهمة المقترحة الأصلية امتحانًا عاجلًا
 * خلال 3 أيام أو أقل بينما المهمة المختارة ليست امتحانًا عاجلًا.)
 */
export const SWAP_PRIORITY_GAP_WARNING_THRESHOLD = 15;

/** عتبات الأيام لحساب قرب الامتحان */
export const EXAM_PROXIMITY_THRESHOLDS = {
  /** 3 أيام أو أقل (شامل اليوم أو المتأخر) */
  within3Days: 3,
  /** من 4 إلى 7 أيام */
  within7Days: 7,
  /** من 8 إلى 14 يومًا */
  within14Days: 14,
} as const;

/** أوزان قرب الامتحان (الحد الأقصى: 30 نقطة) */
export const EXAM_PROXIMITY_WEIGHTS = {
  /** امتحان خلال 3 أيام أو أقل */
  within3DaysExam: 30,
  /** مهمة أو واجب في نفس مادة امتحان خلال 3 أيام أو أقل */
  within3DaysRelatedTask: 24,
  /** امتحان أو مهمة مرتبطة به خلال 4–7 أيام (عُدّلت من 18 إلى 14 لتوافق أولوية الواجب المتأخر في المثال 5) */
  within7Days: 14,
  /** امتحان أو مهمة مرتبطة به خلال 8–14 يومًا */
  within14Days: 8,
  /** أبعد من 14 يومًا أو لا يوجد امتحان مرتبط أو مهمة بدون تاريخ */
  furtherOrNone: 0,
} as const;

/** أوزان التراكم والتأخير (الحد الأقصى: 20 نقطة = 12 + 8) */
export const BACKLOG_WEIGHTS = {
  /** المهمة نفسها متأخرة عن موعدها */
  taskOverdue: 12,
  /** موعد المهمة اليوم */
  taskDueToday: 6,
  /** المادة عليها 3 مهام متأخرة فأكثر */
  subjectHighOverdue: 8,
  /** المادة عليها مهمة أو مهمتان متأخرتان */
  subjectModerateOverdue: 4,
} as const;

/** عتبات كشف التراكم */
export const BACKLOG_THRESHOLDS = {
  /** عدد المهام المتأخرة في المادة لاحتساب التراكم المرتفع */
  subjectHighOverdueCount: 3,
  /** أقل عدد مرات تأجيل تُعدّ فيه المهمة «مؤجلة كثيرًا» */
  deferredOftenCount: 2,
  /** إجمالي المهام المتأخرة لرفع مستوى التراكم إلى «يحتاج انتباهًا» */
  attentionOverdueCount: 3,
  /** إجمالي المهام المؤجلة مرتين فأكثر لرفع المستوى إلى «يحتاج انتباهًا» */
  attentionDeferredOftenCount: 2,
} as const;

/** أوزان التأجيل المتكرر (الحد الأقصى: 15 نقطة) */
export const DEFERRAL_WEIGHTS = {
  /** تأجلت مرة واحدة */
  once: 8,
  /** تأجلت مرتين */
  twice: 12,
  /** تأجلت 3 مرات فأكثر */
  threeOrMore: 15,
} as const;

/** أوزان أهمية الدرس (الحد الأقصى: 12 نقطة) */
export const IMPORTANCE_WEIGHTS = {
  /** درس مهم */
  important: 12,
  /** درس عادي (الافتراضي) */
  normal: 6,
  /** درس خفيف */
  light: 2,
  /** الامتحان يحصل تلقائيًا على وزن الأهمية المرتفعة */
  examAutomatic: 12,
} as const;

/** أوزان الدروس السابقة / الترابط بين الدروس (الحد الأقصى: 10 نقاط) */
export const PREREQUISITE_WEIGHTS = {
  /** درس أساسي غير معطَّل يفتح عليه درس لاحق لم ينتهِ بعد */
  unlocksNextLesson: 10,
  /** درس يعتمد على درس سابق لم ينتهِ بعد */
  blockedByUnfinished: 0,
} as const;

/**
 * حالات الدرس السبع التي تُعدّ فيها المتطلبات السابقة «مكتملة» بما يكفي
 * للانتقال إلى الدرس اللاحق المعتمد عليها.
 */
export const PREREQUISITE_COMPLETED_STATUSES: readonly LessonStatus[] = [
  AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
  AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
  AR_STRINGS.curriculum.lessonStatuses.mastered,
] as const;

/** أوزان نسبة تقدم المادة (الحد الأقصى: 8 نقاط) */
export const SUBJECT_PROGRESS_WEIGHTS = {
  /** المادة بها دروس ونسبة تقدمها 0% */
  zeroPercent: 8,
  /** نسبة تقدم المادة بين 1% و29% */
  under30Percent: 5,
  /** نسبة تقدم المادة بين 30% و69% */
  between30And69Percent: 2,
  /** نسبة تقدم المادة 70% فأكثر */
  seventyOrMorePercent: 0,
  /** المادة بلا دروس («لا توجد دروس») أو مهمة عامة بلا مادة */
  noLessons: 0,
} as const;

/** عتبات نسب تقدم المادة */
export const SUBJECT_PROGRESS_THRESHOLDS = {
  under30: 30,
  seventyOrMore: 70,
} as const;

/** أوزان الهدف الأسبوعي (الحد الأقصى: 5 نقاط) */
export const WEEKLY_GOAL_WEIGHTS = {
  /** المهمة داخل الأسبوع الحالي أو متأخرة، وما زال هناك وقت متبقٍ في الهدف الأسبوعي */
  inCurrentWeekOrOverdueAndGoalRemaining: 5,
  /** غير ذلك (خارج الأسبوع الحالي أو اكتمل الهدف الأسبوعي أو مهمة بدون تاريخ) */
  otherwise: 0,
} as const;

/**
 * ثوابت التعامل مع التأخير وإعادة الجدولة المقترحة (المهمة 8ب).
 * ملاحظة معتمدة: لا تُخصم مدة الحصص الأسبوعية المتكررة أو الاستثنائية من السعة اليومية،
 * ولا تُستخدم سجلات الأداء أو الوقت الفعلي في حساب السعة أو التقدير قبل المرحلة الثالثة.
 */

/** الهدف اليومي الافتراضي للدراسة (بالدقائق) عند عدم حفظ ملف دراسي بعد */
export const DEFAULT_DAILY_TARGET_MINUTES = 120;

/** المدة التقديرية الافتراضية (بالدقائق) لأي مهمة لم يحدد الطالب لها وقتًا تقديريًا */
export const DEFAULT_TASK_ESTIMATED_MINUTES = 30;

/** الحد الأقصى للمهام المنقولة (المُعاد جدولتها) من نفس المادة في يوم واحد */
export const MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY = 2;

/** أفق البحث بالأيام لإيجاد يوم مناسب لكل مهمة متأخرة (4 أسابيع كاملة) */
export const RESCHEDULE_LOOKAHEAD_DAYS = 28;

