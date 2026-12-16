import {describe, expect, it} from 'vitest';
import type {SubjectRecord} from './curriculum';
import {
  generateWeekSchedule,
  getStandardWeekday,
  shiftScheduleWeekAnchor,
  validateClassExceptionInput,
  validateRecurringClassInput,
  type ClassExceptionRecord,
  type RecurringClassRecord,
} from './weeklySchedule';

const physicsSubject: SubjectRecord = {
  id: 'sub-phys',
  name: 'الفيزياء',
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
};

const mathSubject: SubjectRecord = {
  id: 'sub-math',
  name: 'الرياضيات',
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
};

describe('منطق جدول الدروس الأسبوعي المتكرر والاستثناءات (المهمة 6)', () => {
  it('يتحقق من مدخلات الدرس المتكرر ويدعم عدم تحديد ساعة (يوم كامل YYYY-MM-DD)', () => {
    const emptyTitle = validateRecurringClassInput(
      {subjectId: 'sub-phys', lessonTitle: '  ', daysOfWeek: [0, 2]},
      [physicsSubject],
    );
    expect(emptyTitle.ok).toBe(false);

    const noDays = validateRecurringClassInput(
      {subjectId: 'sub-phys', lessonTitle: 'فيزياء', daysOfWeek: []},
      [physicsSubject],
    );
    expect(noDays.ok).toBe(false);

    const missingSubject = validateRecurringClassInput(
      {subjectId: 'unknown', lessonTitle: 'فيزياء', daysOfWeek: [0]},
      [physicsSubject],
    );
    expect(missingSubject.ok).toBe(false);

    const badTime = validateRecurringClassInput(
      {
        subjectId: 'sub-phys',
        lessonTitle: 'فيزياء',
        daysOfWeek: [0],
        time: '25:99',
      },
      [physicsSubject],
    );
    expect(badTime.ok).toBe(false);

    // إضافة درس الفيزياء كل أحد (0) وثلاثاء (2) دون ساعة -> يوم كامل
    const validFullDay = validateRecurringClassInput(
      {
        subjectId: 'sub-phys',
        lessonTitle: 'حصة الفيزياء الأساسية',
        teacherName: 'أ. محمود',
        daysOfWeek: [2, 0, 2],
      },
      [physicsSubject],
    );
    expect(validFullDay.ok).toBe(true);
    if (validFullDay.ok) {
      expect(validFullDay.value.daysOfWeek).toEqual([0, 2]);
      expect(validFullDay.value.time).toBeUndefined();
    }
  });

  it('يرتب أيام الأسبوع وفق إعداد بداية الأسبوع ويربط الحصص المتكررة بأيامها الصحيحة', () => {
    // 2026-12-15 هو الثلاثاء (standardDay = 2)
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-1',
        subjectId: 'sub-phys',
        lessonTitle: 'فيزياء — أحد وثلاثاء',
        daysOfWeek: [0, 2], // الأحد والثلاثاء
        time: '16:00',
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
    ];

    // 1. الافتراضي: بداية الأسبوع السبت (6) -> 2026-12-12 إلى 2026-12-18
    const cairoDefaultWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: recurring,
      exceptions: [],
      weekStartDay: 6,
    });
    expect(cairoDefaultWeek.weekRange.start).toBe('2026-12-12');
    expect(cairoDefaultWeek.weekRange.end).toBe('2026-12-18');
    expect(cairoDefaultWeek.days[0].dayMeta.name).toBe('السبت');
    expect(cairoDefaultWeek.days[6].dayMeta.name).toBe('الجمعة');
    // الأحد 2026-12-13 والثلاثاء 2026-12-15
    expect(cairoDefaultWeek.days[1].date).toBe('2026-12-13');
    expect(cairoDefaultWeek.days[1].occurrences).toHaveLength(1);
    expect(cairoDefaultWeek.days[3].date).toBe('2026-12-15');
    expect(cairoDefaultWeek.days[3].occurrences).toHaveLength(1);

    // 2. إذا غيّر المستخدم بداية الأسبوع في الإعدادات إلى الأحد (0) -> تظل الحصص في الأحد والثلاثاء
    const sundayStartWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: recurring,
      exceptions: [],
      weekStartDay: 0,
    });
    expect(sundayStartWeek.weekRange.start).toBe('2026-12-13');
    expect(sundayStartWeek.weekRange.end).toBe('2026-12-19');
    expect(sundayStartWeek.days[0].dayMeta.name).toBe('الأحد');
    expect(sundayStartWeek.days[0].occurrences).toHaveLength(1);
    expect(sundayStartWeek.days[2].dayMeta.name).toBe('الثلاثاء');
    expect(sundayStartWeek.days[2].occurrences).toHaveLength(1);
  });

  it('يتعامل مع الاستثناءات (تعديل موعد، إلغاء موعد، وإضافة درس استثنائي) دون تغيير الأسبوع القادم', () => {
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-phys',
        subjectId: 'sub-phys',
        lessonTitle: 'حصة الفيزياء',
        daysOfWeek: [0, 2], // الأحد والثلاثاء
        time: '16:00',
        createdAt: '2026-12-15T10:00:00Z',
        updatedAt: '2026-12-15T10:00:00Z',
      },
    ];

    const exceptions: ClassExceptionRecord[] = [
      // إلغاء حصة الأحد 2026-12-13 فقط
      {
        id: 'exc-cancel',
        recurringClassId: 'rec-phys',
        type: 'cancelled',
        originalDate: '2026-12-13',
        createdAt: '2026-12-15T10:00:00Z',
      },
      // تعديل حصة الثلاثاء 2026-12-15 إلى الساعة 18:30 ونقلها إلى الأربعاء 2026-12-16
      {
        id: 'exc-mod',
        recurringClassId: 'rec-phys',
        type: 'modified',
        originalDate: '2026-12-15',
        overrideDate: '2026-12-16',
        lessonTitle: 'مراجعة الفيزياء (موعد بديل)',
        time: '18:30',
        createdAt: '2026-12-15T10:00:00Z',
      },
      // إضافة درس استثنائي يوم الخميس 2026-12-17 دون ساعة (يوم كامل YYYY-MM-DD)
      {
        id: 'exc-add',
        type: 'added',
        originalDate: '2026-12-17',
        subjectId: 'sub-math',
        lessonTitle: 'حصة رياضيات إضافية',
        createdAt: '2026-12-15T10:00:00Z',
      },
    ];

    // الأسبوع الحالي (السبت 2026-12-12 – الجمعة 2026-12-18)
    const thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: recurring,
      exceptions,
      weekStartDay: 6,
    });

    // الأحد 13: ملغى
    const sunday = thisWeek.days.find((d) => d.date === '2026-12-13');
    expect(sunday?.occurrences).toHaveLength(0);
    expect(sunday?.cancelledOccurrences).toHaveLength(1);

    // الثلاثاء 15: فاضي لأن الحصة انتقلت ليوم الأربعاء
    const tuesday = thisWeek.days.find((d) => d.date === '2026-12-15');
    expect(tuesday?.occurrences).toHaveLength(0);

    // الأربعاء 16: الموعد المعدل
    const wednesday = thisWeek.days.find((d) => d.date === '2026-12-16');
    expect(wednesday?.occurrences).toHaveLength(1);
    expect(wednesday?.occurrences[0]).toMatchObject({
      source: 'modified',
      lessonTitle: 'مراجعة الفيزياء (موعد بديل)',
      time: '18:30',
      originalDate: '2026-12-15',
      date: '2026-12-16',
    });

    // الخميس 17: الدرس الاستثنائي (بدون ساعة)
    const thursday = thisWeek.days.find((d) => d.date === '2026-12-17');
    expect(thursday?.occurrences).toHaveLength(1);
    expect(thursday?.occurrences[0]).toMatchObject({
      source: 'added',
      subjectId: 'sub-math',
      lessonTitle: 'حصة رياضيات إضافية',
      time: undefined,
    });

    // الأسبوع القادم (2026-12-19 – 2026-12-25): تعود القاعدة الأساسية كما هي دون تأثر
    const nextAnchor = shiftScheduleWeekAnchor('2026-12-15', 1);
    const nextWeek = generateWeekSchedule({
      anchorDate: nextAnchor,
      recurringClasses: recurring,
      exceptions,
      weekStartDay: 6,
    });

    const nextSunday = nextWeek.days.find((d) => d.date === '2026-12-20');
    const nextTuesday = nextWeek.days.find((d) => d.date === '2026-12-22');
    const nextWednesday = nextWeek.days.find((d) => d.date === '2026-12-23');
    const nextThursday = nextWeek.days.find((d) => d.date === '2026-12-24');

    expect(nextSunday?.occurrences).toHaveLength(1);
    expect(nextSunday?.occurrences[0].time).toBe('16:00');
    expect(nextTuesday?.occurrences).toHaveLength(1);
    expect(nextTuesday?.occurrences[0].lessonTitle).toBe('حصة الفيزياء');
    expect(nextTuesday?.occurrences[0].time).toBe('16:00');
    expect(nextWednesday?.occurrences).toHaveLength(0);
    expect(nextThursday?.occurrences).toHaveLength(0);
  });

  it('يرفض الأوقات غير الموجودة في انتقال التوقيت الصيفي حسب المنطقة الزمنية المحفوظة ويقبل اليوم الكامل دون ساعة', () => {
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-fri',
        subjectId: 'sub-phys',
        lessonTitle: 'حصة الجمعة',
        daysOfWeek: [getStandardWeekday('2026-04-24')], // 5 = الجمعة
        createdAt: '2026-04-01T10:00:00Z',
        updatedAt: '2026-04-01T10:00:00Z',
      },
    ];

    // 00:30 يوم 2026-04-24 غير موجود في Africa/Cairo (بدء التوقيت الصيفي)
    const dstGapCairo = validateClassExceptionInput(
      {
        type: 'added',
        originalDate: '2026-04-24',
        subjectId: 'sub-phys',
        lessonTitle: 'مراجعة ليلية',
        time: '00:30',
      },
      [physicsSubject, mathSubject],
      recurring,
      'Africa/Cairo',
    );
    expect(dstGapCairo.ok).toBe(false);

    // نفس الساعة صالحة في Asia/Riyadh لأنها لا تطبق التوقيت الصيفي المصري
    const validRiyadh = validateClassExceptionInput(
      {
        type: 'added',
        originalDate: '2026-04-24',
        subjectId: 'sub-phys',
        lessonTitle: 'مراجعة ليلية',
        time: '00:30',
      },
      [physicsSubject, mathSubject],
      recurring,
      'Asia/Riyadh',
    );
    expect(validRiyadh.ok).toBe(true);

    // إذا حاول الطالب إلغاء حصة متكررة بتاريخ لا يتكرر فيه الدرس، يُرفض
    const wrongDayCancel = validateClassExceptionInput(
      {
        type: 'cancelled',
        recurringClassId: 'rec-fri',
        originalDate: '2026-04-25', // السبت
      },
      [physicsSubject],
      recurring,
      'Africa/Cairo',
    );
    expect(wrongDayCancel.ok).toBe(false);
  });

  it('يرفض نقل حصة متكررة إلى تاريخ فجوة التوقيت الصيفي إذا ورثت وقتًا غير موجود دون تعديل الساعة', () => {
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-thu-night',
        subjectId: 'sub-phys',
        lessonTitle: 'مراجعة منتصف الليل',
        daysOfWeek: [getStandardWeekday('2026-04-23')], // 4 = الخميس
        time: '00:30',
        createdAt: '2026-04-01T10:00:00Z',
        updatedAt: '2026-04-01T10:00:00Z',
      },
    ];

    // نقل الخميس 2026-04-23 إلى الجمعة 2026-04-24 دون تمرير ساعة جديدة -> يرث 00:30 غير الموجودة في القاهرة
    const inheritedGap = validateClassExceptionInput(
      {
        type: 'modified',
        recurringClassId: 'rec-thu-night',
        originalDate: '2026-04-23',
        overrideDate: '2026-04-24',
      },
      [physicsSubject],
      recurring,
      'Africa/Cairo',
    );
    expect(inheritedGap.ok).toBe(false);

    // عند تعديل الساعة إلى 01:30 أو مسح الساعة (يوم كامل) يُقبل النقل
    const validReschedule = validateClassExceptionInput(
      {
        type: 'modified',
        recurringClassId: 'rec-thu-night',
        originalDate: '2026-04-23',
        overrideDate: '2026-04-24',
        time: '01:30',
      },
      [physicsSubject],
      recurring,
      'Africa/Cairo',
    );
    expect(validReschedule.ok).toBe(true);

    const validFullDayReschedule = validateClassExceptionInput(
      {
        type: 'modified',
        recurringClassId: 'rec-thu-night',
        originalDate: '2026-04-23',
        overrideDate: '2026-04-24',
        clearTime: true,
      },
      [physicsSubject],
      recurring,
      'Africa/Cairo',
    );
    expect(validFullDayReschedule.ok).toBe(true);
  });

  it('يوسم الحصة المتكررة الواقعة في فجوة التوقيت الصيفي (2026-04-24 00:30) دون تغييرها بصمت', () => {
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-fri-gap',
        subjectId: 'sub-phys',
        lessonTitle: 'حصة فجوة الصيفي',
        daysOfWeek: [getStandardWeekday('2026-04-24')], // 5 = الجمعة
        time: '00:30',
        createdAt: '2026-04-01T10:00:00Z',
        updatedAt: '2026-04-01T10:00:00Z',
      },
    ];

    const cairoWeek = generateWeekSchedule({
      anchorDate: '2026-04-24',
      recurringClasses: recurring,
      exceptions: [],
      weekStartDay: 6,
      timeZone: 'Africa/Cairo',
    });
    const fridayCairo = cairoWeek.days.find((d) => d.date === '2026-04-24');
    expect(fridayCairo?.occurrences).toHaveLength(1);
    expect(fridayCairo?.occurrences[0]).toMatchObject({
      date: '2026-04-24',
      time: '00:30', // لم تتغير بصمت
      dstStatus: 'non_existent',
    });
    expect(fridayCairo?.occurrences[0].utcStartIso).toBeUndefined();

    // نفس الحصة في منطقة زمنية بلا توقيت صيفي (Asia/Riyadh) تُعد عادية
    const riyadhWeek = generateWeekSchedule({
      anchorDate: '2026-04-24',
      recurringClasses: recurring,
      exceptions: [],
      weekStartDay: 6,
      timeZone: 'Asia/Riyadh',
    });
    const fridayRiyadh = riyadhWeek.days.find((d) => d.date === '2026-04-24');
    expect(fridayRiyadh?.occurrences[0]).toMatchObject({
      date: '2026-04-24',
      time: '00:30',
      dstStatus: 'normal',
      utcStartIso: '2026-04-23T21:30:00.000Z',
    });

    // عند تعديل ذلك الموعد فقط إلى وقت صالح (01:30) يصبح عاديًا في القاهرة
    const overriddenWeek = generateWeekSchedule({
      anchorDate: '2026-04-24',
      recurringClasses: recurring,
      exceptions: [
        {
          id: 'exc-fix-gap',
          recurringClassId: 'rec-fri-gap',
          type: 'modified',
          originalDate: '2026-04-24',
          time: '01:30',
          createdAt: '2026-04-10T10:00:00Z',
        },
      ],
      weekStartDay: 6,
      timeZone: 'Africa/Cairo',
    });
    const fridayFixed = overriddenWeek.days.find((d) => d.date === '2026-04-24');
    expect(fridayFixed?.occurrences[0]).toMatchObject({
      source: 'modified',
      time: '01:30',
      dstStatus: 'normal',
      utcStartIso: '2026-04-23T22:30:00.000Z', // UTC+3 بعد بدء التوقيت الصيفي
    });
  });

  it('يعرض الحصة المتكررة في ساعة متكررة عند انتهاء التوقيت الصيفي (2026-10-29 23:30) مرة واحدة بالحدوث الأول', () => {
    const recurring: RecurringClassRecord[] = [
      {
        id: 'rec-thu-repeat',
        subjectId: 'sub-math',
        lessonTitle: 'حصة نهاية التوقيت الصيفي',
        daysOfWeek: [getStandardWeekday('2026-10-29')], // 4 = الخميس
        time: '23:30',
        createdAt: '2026-10-01T10:00:00Z',
        updatedAt: '2026-10-01T10:00:00Z',
      },
    ];

    const cairoWeek = generateWeekSchedule({
      anchorDate: '2026-10-29',
      recurringClasses: recurring,
      exceptions: [],
      weekStartDay: 6,
      timeZone: 'Africa/Cairo',
    });
    const thursday = cairoWeek.days.find((d) => d.date === '2026-10-29');
    expect(thursday?.occurrences).toHaveLength(1); // مرة واحدة فقط دون تكرار
    expect(thursday?.occurrences[0]).toMatchObject({
      date: '2026-10-29',
      time: '23:30',
      dstStatus: 'repeated',
      // الحدوث الأول (UTC+3): 23:30 - 3 ساعات = 20:30 UTC
      utcStartIso: '2026-10-29T20:30:00.000Z',
    });
  });

  it('يتجاهل overrideDate الفارغة ("") في الدرس الاستثنائي ويعرضه على originalDate الصحيح (2026-12-17)', () => {
    const week = generateWeekSchedule({
      anchorDate: '2026-12-16',
      recurringClasses: [],
      exceptions: [
        {
          id: 'exc-empty-override',
          type: 'added',
          originalDate: '2026-12-17',
          overrideDate: '' as unknown as ClassExceptionRecord['overrideDate'],
          subjectId: 'sub-phys',
          lessonTitle: 'درس الخميس الاستثنائي',
          createdAt: '2026-12-16T10:00:00Z',
        },
      ],
      weekStartDay: 6,
      timeZone: 'Africa/Cairo',
    });
    const thursday = week.days.find((d) => d.date === '2026-12-17');
    expect(thursday?.occurrences).toHaveLength(1);
    expect(thursday?.occurrences[0].lessonTitle).toBe('درس الخميس الاستثنائي');
  });
});
