import {describe, expect, it} from 'vitest';
import {type LessonRecord, type SubjectRecord} from '@/src/domain/curriculum';
import {
  buildPriorityPlan,
  detectBacklog,
  type PlanningTaskInput,
} from '@/src/domain/planning';
import {
  BACKLOG_WEIGHTS,
  DEFERRAL_WEIGHTS,
  EXAM_PROXIMITY_WEIGHTS,
  IMPORTANCE_WEIGHTS,
  MAX_PRIORITY_SCORE,
  PREREQUISITE_WEIGHTS,
  SUBJECT_PROGRESS_WEIGHTS,
  SWAP_PRIORITY_GAP_WARNING_THRESHOLD,
  WEEKLY_GOAL_WEIGHTS,
} from '@/src/domain/planningConfig';
import {AR_STRINGS} from '@/src/i18n/ar';

const ISO_BASE = '2026-12-01T10:00:00.000Z';

function makeSubject(id: string, name: string): SubjectRecord {
  return {
    id,
    name,
    createdAt: ISO_BASE,
    updatedAt: ISO_BASE,
  };
}

function makeLesson(
  overrides: Partial<LessonRecord> & {
    id: string;
    subjectId: string;
    title: string;
  },
): LessonRecord {
  return {
    status: AR_STRINGS.curriculum.lessonStatuses.notStarted,
    importance: 'normal',
    createdAt: ISO_BASE,
    updatedAt: ISO_BASE,
    ...overrides,
  };
}

function makeTask(
  overrides: Partial<PlanningTaskInput> & {
    id: string;
    title: string;
  },
): PlanningTaskInput {
  return {
    type: 'task',
    dueDate: '2026-12-16',
    status: 'pending',
    deferCount: 0,
    createdAt: ISO_BASE,
    ...overrides,
  };
}

describe('محرك ترتيب الأولويات وكشف التراكمات (المهمة 8أ)', () => {
  it('يتطابق مجموع الأوزان القصوى للعوامل السبعة مع 100 نقطة تمامًا', () => {
    const sum =
      EXAM_PROXIMITY_WEIGHTS.within3DaysExam +
      (BACKLOG_WEIGHTS.taskOverdue + BACKLOG_WEIGHTS.subjectHighOverdue) +
      DEFERRAL_WEIGHTS.threeOrMore +
      IMPORTANCE_WEIGHTS.important +
      PREREQUISITE_WEIGHTS.unlocksNextLesson +
      SUBJECT_PROGRESS_WEIGHTS.zeroPercent +
      WEEKLY_GOAL_WEIGHTS.inCurrentWeekOrOverdueAndGoalRemaining;

    expect(sum).toBe(MAX_PRIORITY_SCORE);
    expect(MAX_PRIORITY_SCORE).toBe(100);
  });

  it('المثال 1: امتحان فيزياء بعد 3 أيام (49) يسبق واجبًا عربيًا متأخرًا (29)، وامتحان بعد 10 أيام يحصل على 22', () => {
    // الأحد 2026-12-13 داخل أسبوع السبت 12 ديسمبر – الجمعة 18 ديسمبر
    const subjects = [
      makeSubject('sub-phys', 'الفيزياء'),
      makeSubject('sub-arab', 'العربي'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-p1',
        subjectId: 'sub-phys',
        title: 'التيار الكهربي',
        status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched, // 33% -> 2 نقاط
      }),
      makeLesson({
        id: 'les-a1',
        subjectId: 'sub-arab',
        title: 'النحو',
        status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched, // 33% -> 2 نقاط
      }),
    ];

    const tasks = [
      makeTask({
        id: 't-arab-hw',
        title: 'واجب نحو',
        type: 'homework',
        subjectId: 'sub-arab',
        dueDate: '2026-12-12', // متأخر يومًا (12 + 4 = 16)
      }),
      makeTask({
        id: 't-phys-exam',
        title: 'امتحان الفيزياء الشهري',
        type: 'exam',
        subjectId: 'sub-phys',
        dueDate: '2026-12-16', // بعد 3 أيام
      }),
    ];

    const plan = buildPriorityPlan({
      tasks,
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual([
      't-phys-exam',
      't-arab-hw',
    ]);
    expect(plan.currentTask?.score).toBe(49);
    expect(plan.currentTask?.isUrgentExam).toBe(true);
    expect(plan.currentTask?.reason).toBe('لأن امتحان الفيزياء بعد 3 أيام.');
    expect(plan.nextTask?.score).toBe(29);

    // ملاحظة امتحان بعد 10 أيام (خارج الأسبوع الحالي -> الهدف الأسبوعي = 0)
    const tenDayPlan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-phys-exam-10',
          title: 'امتحان بعد 10 أيام',
          type: 'exam',
          subjectId: 'sub-phys',
          dueDate: '2026-12-23',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });
    expect(tenDayPlan.currentTask?.score).toBe(22);
    expect(tenDayPlan.currentTask?.isUrgentExam).toBe(false);
  });

  it('المثال 2: مهمة مؤجلة 3 مرات (31) تسبق مهمة غير مؤجلة في مادة 0% (19)', () => {
    const subjects = [
      makeSubject('sub-chem', 'الكيمياء'),
      makeSubject('sub-bio', 'الأحياء'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-c1',
        subjectId: 'sub-chem',
        title: 'الروابط',
        status: AR_STRINGS.curriculum.lessonStatuses.inProgress, // 17% -> 5 نقاط
      }),
      makeLesson({
        id: 'les-b1',
        subjectId: 'sub-bio',
        title: 'الدعامة',
        status: AR_STRINGS.curriculum.lessonStatuses.notStarted, // 0% -> 8 نقاط
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-bio',
          title: 'مذاكرة الدعامة',
          subjectId: 'sub-bio',
          dueDate: '2026-12-16',
          deferCount: 0,
        }),
        makeTask({
          id: 't-chem',
          title: 'مذاكرة الروابط',
          subjectId: 'sub-chem',
          dueDate: '2026-12-16',
          status: 'deferred',
          deferCount: 3, // 15 نقطة
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual(['t-chem', 't-bio']);
    expect(plan.currentTask?.score).toBe(31);
    expect(plan.currentTask?.breakdown.deferral).toBe(15);
    expect(plan.nextTask?.score).toBe(19);
  });

  it('المثال 3: مهمة في مادة تقدمها 0% (19) تسبق مهمة في مادة تقدمها 70% فأكثر (11)', () => {
    const subjects = [
      makeSubject('sub-math', 'الرياضيات'),
      makeSubject('sub-eng', 'الإنجليزي'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-m1',
        subjectId: 'sub-math',
        title: 'التفاضل',
        status: AR_STRINGS.curriculum.lessonStatuses.notStarted, // 0% -> 8
      }),
      makeLesson({
        id: 'les-e1',
        subjectId: 'sub-eng',
        title: 'الوحدة الأولى',
        status: AR_STRINGS.curriculum.lessonStatuses.mastered, // 100% -> 0
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-eng',
          title: 'مراجعة إنجليزي',
          subjectId: 'sub-eng',
          dueDate: '2026-12-16',
        }),
        makeTask({
          id: 't-math',
          title: 'بدء التفاضل',
          subjectId: 'sub-math',
          dueDate: '2026-12-16',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual(['t-math', 't-eng']);
    expect(plan.currentTask?.score).toBe(19);
    expect(plan.nextTask?.score).toBe(11);
  });

  it('المثال 4: إعادة الترتيب بالدرس السابق — الدرس الأساسي (26) يتقدم على الدرس المعتمد عليه (28)', () => {
    const subjects = [makeSubject('sub-phys', 'الفيزياء')];
    // متوسط التقدم: (0 + 33.33) / 2 = 17% -> 5 نقاط
    const lessons = [
      makeLesson({
        id: 'les-base',
        subjectId: 'sub-phys',
        title: 'أساسيات التيار',
        status: AR_STRINGS.curriculum.lessonStatuses.notStarted,
        importance: 'normal',
      }),
      makeLesson({
        id: 'les-next',
        subjectId: 'sub-phys',
        title: 'الدوائر المغلقة',
        status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
        importance: 'important',
        prerequisiteLessonIds: ['les-base'],
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-next',
          title: 'حل الدوائر المغلقة',
          subjectId: 'sub-phys',
          lessonId: 'les-next',
          dueDate: '2026-12-13', // اليوم (+6) + مهم (+12) + تقدم (+5) + أسبوعي (+5) = 28
        }),
        makeTask({
          id: 't-base',
          title: 'مذاكرة أساسيات التيار',
          subjectId: 'sub-phys',
          lessonId: 'les-base',
          dueDate: '2026-12-16', // عادي (+6) + يفتح درسًا (+10) + تقدم (+5) + أسبوعي (+5) = 26
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual(['t-base', 't-next']);
    expect(plan.currentTask?.score).toBe(26);
    expect(plan.currentTask?.promotedAsPrerequisiteFor).toBe('الدوائر المغلقة');
    expect(plan.nextTask?.score).toBe(28);
    expect(plan.nextTask?.blockedByPrerequisiteTitles).toEqual([
      'أساسيات التيار',
    ]);
  });

  it('المثال 5: واجب الفرنساوي المتأخر (36) يسبق امتحان التاريخ بعد 6 أيام (33) بعد تعديل وزن 4–7 أيام إلى 14', () => {
    // السبت 2026-12-12 بداية الأسبوع (حتى الجمعة 2026-12-18)
    const subjects = [
      makeSubject('sub-fr', 'الفرنساوي'),
      makeSubject('sub-hist', 'التاريخ'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-fr',
        subjectId: 'sub-fr',
        title: 'الدرس الأول',
        status: AR_STRINGS.curriculum.lessonStatuses.inProgress, // 17% -> 5
      }),
      makeLesson({
        id: 'les-hist',
        subjectId: 'sub-hist',
        title: 'الحملة الفرنسية',
        status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched, // 33% -> 2
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-hist-exam',
          title: 'امتحان التاريخ',
          type: 'exam',
          subjectId: 'sub-hist',
          dueDate: '2026-12-18', // بعد 6 أيام: 14 + 12 + 2 + 5 = 33
        }),
        makeTask({
          id: 't-fr-hw-1',
          title: 'واجب فرنساوي 1',
          type: 'homework',
          subjectId: 'sub-fr',
          dueDate: '2026-12-10', // متأخر (12 + 8) + 6 + 5 + 5 = 36
        }),
        makeTask({
          id: 't-fr-hw-2',
          title: 'واجب فرنساوي 2',
          type: 'homework',
          subjectId: 'sub-fr',
          dueDate: '2026-12-11',
        }),
        makeTask({
          id: 't-fr-hw-3',
          title: 'واجب فرنساوي 3',
          type: 'homework',
          subjectId: 'sub-fr',
          dueDate: '2026-12-11',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-12',
    });

    const frItem = plan.rankedTasks.find((r) => r.task.id === 't-fr-hw-1')!;
    const histItem = plan.rankedTasks.find((r) => r.task.id === 't-hist-exam')!;
    expect(frItem.score).toBe(36);
    expect(histItem.score).toBe(33);
    expect(histItem.isUrgentExam).toBe(false);
    expect(plan.rankedTasks.indexOf(frItem)).toBeLessThan(
      plan.rankedTasks.indexOf(histItem),
    );
  });

  it('المثال 6: كسر التعادل عند تساوي النقاط (19/19) — الأسبق في الساعة (16:00) يسبق (20:00) وبدون ساعة', () => {
    const subjects = [makeSubject('sub-1', 'الكيمياء')];
    const lessons = [
      makeLesson({
        id: 'les-1',
        subjectId: 'sub-1',
        title: 'الدرس الأول',
        status: AR_STRINGS.curriculum.lessonStatuses.notStarted, // 0% -> 8
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-notime',
          title: 'مهمة بدون ساعة',
          subjectId: 'sub-1',
          dueDate: '2026-12-16',
        }),
        makeTask({
          id: 't-20',
          title: 'مهمة المساء',
          subjectId: 'sub-1',
          dueDate: '2026-12-16',
          dueTime: '20:00',
        }),
        makeTask({
          id: 't-16',
          title: 'مهمة العصر',
          subjectId: 'sub-1',
          dueDate: '2026-12-16',
          dueTime: '16:00',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual([
      't-16',
      't-20',
      't-notime',
    ]);
    expect(plan.rankedTasks.every((r) => r.score === 19)).toBe(true);
  });

  it('المهمة بدون تاريخ: عجلتها صفر وتأتي دائمًا بعد كل المهام المؤرخة حتى لو كانت نقاطها أعلى', () => {
    const subjects = [
      makeSubject('sub-zero', 'الفلسفة'),
      makeSubject('sub-empty', 'الجغرافيا'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-z1',
        subjectId: 'sub-zero',
        title: 'درس مهم',
        importance: 'important',
      }),
      makeLesson({
        id: 'les-light',
        subjectId: 'sub-empty',
        title: 'درس خفيف',
        importance: 'light',
        status: AR_STRINGS.curriculum.lessonStatuses.mastered,
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-undated',
          title: 'مهمة مفتوحة بدون تاريخ',
          subjectId: 'sub-zero',
          lessonId: 'les-z1',
          dueDate: undefined,
          deferCount: 3, // 15 + 12 + 8 = 35
        }),
        makeTask({
          id: 't-dated-low',
          title: 'مهمة مؤرخة خفيفة',
          subjectId: 'sub-empty',
          lessonId: 'les-light',
          dueDate: '2026-12-29', // خارج الأسبوع: 2 نقطة فقط
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual([
      't-dated-low',
      't-undated',
    ]);
    const undated = plan.nextTask!;
    expect(undated.isUndated).toBe(true);
    expect(undated.breakdown.examProximity).toBe(0);
    expect(undated.breakdown.backlog).toBe(0);
    expect(undated.breakdown.weeklyGoal).toBe(0);
    expect(undated.score).toBe(35);
    expect(plan.currentTask?.score).toBe(2);
  });

  it('القاعدة الثابتة للامتحان العاجل: يسبق مهمة أعلى نقاطًا ولا يتقدمه درس سابق غير عاجل، والأقرب بين امتحانين يسبق', () => {
    const subjects = [
      makeSubject('sub-eng', 'الإنجليزي'),
      makeSubject('sub-heavy', 'الأحياء'),
    ];
    const lessons = [
      makeLesson({
        id: 'les-prereq',
        subjectId: 'sub-eng',
        title: 'قواعد أساسية',
        status: AR_STRINGS.curriculum.lessonStatuses.notStarted,
      }),
      makeLesson({
        id: 'les-exam',
        subjectId: 'sub-eng',
        title: 'مراجعة شاملة',
        status: AR_STRINGS.curriculum.lessonStatuses.mastered,
        prerequisiteLessonIds: ['les-prereq'],
      }),
      makeLesson({
        id: 'les-h1',
        subjectId: 'sub-heavy',
        title: 'درس ثقيل',
        importance: 'important',
      }),
    ];

    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-heavy',
          title: 'واجب متأخر ومؤجل 3 مرات',
          subjectId: 'sub-heavy',
          lessonId: 'les-h1',
          dueDate: '2026-12-10',
          deferCount: 3, // 20 + 15 + 12 + 8 + 5 = 60
        }),
        makeTask({
          id: 't-heavy-2',
          title: 'متأخر 2',
          subjectId: 'sub-heavy',
          dueDate: '2026-12-10',
        }),
        makeTask({
          id: 't-heavy-3',
          title: 'متأخر 3',
          subjectId: 'sub-heavy',
          dueDate: '2026-12-10',
        }),
        makeTask({
          id: 't-prereq',
          title: 'مذاكرة القواعد الأساسية',
          subjectId: 'sub-eng',
          lessonId: 'les-prereq',
          dueDate: '2026-12-15',
        }),
        makeTask({
          id: 't-exam-day3',
          title: 'امتحان بعد 3 أيام',
          type: 'exam',
          subjectId: 'sub-eng',
          lessonId: 'les-exam',
          dueDate: '2026-12-16',
        }),
        makeTask({
          id: 't-exam-day1',
          title: 'امتحان غدًا',
          type: 'exam',
          subjectId: 'sub-eng',
          dueDate: '2026-12-14',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks[0].task.id).toBe('t-exam-day1');
    expect(plan.rankedTasks[1].task.id).toBe('t-exam-day3');
    expect(plan.rankedTasks[1].isUrgentExam).toBe(true);
    // المهمة المرتبطة بنفس مادة امتحان عاجل تحصل على 24 وليست امتحانًا عاجلًا
    const prereqItem = plan.rankedTasks.find((r) => r.task.id === 't-prereq')!;
    expect(prereqItem.breakdown.examProximity).toBe(24);
    expect(prereqItem.isUrgentExam).toBe(false);
    // الامتحان العاجل يسبق المهمة الثقيلة حتى لو نقاطها أعلى
    const heavyItem = plan.rankedTasks.find((r) => r.task.id === 't-heavy')!;
    expect(heavyItem.score).toBeGreaterThan(plan.rankedTasks[1].score);
  });

  it('المادة التي لا تحتوي على دروس تحصل على 0 نقاط تقدم (وليس 8)، والمهمة المؤجلة القديمة تحسب تأجيلًا واحدًا', () => {
    const subjects = [makeSubject('sub-empty', 'الجيولوجيا')];
    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-legacy-deferred',
          title: 'مهمة مؤجلة بدون عدّاد',
          subjectId: 'sub-empty',
          dueDate: '2026-12-16',
          status: 'deferred',
          deferCount: undefined,
        }),
      ],
      subjects,
      lessons: [],
      today: '2026-12-13',
    });

    const item = plan.currentTask!;
    expect(item.breakdown.subjectProgress).toBe(0);
    expect(item.effectiveDeferCount).toBe(1);
    expect(item.breakdown.deferral).toBe(8);
  });

  it('يدعم التبديل اليدوي للجلسة الحالية فقط (preferredCurrentTaskId) ويعود تلقائيًا عند حذف/إتمام المهمة', () => {
    const subjects = [makeSubject('sub-1', 'الفيزياء')];
    const tasks = [
      makeTask({id: 't-1', title: 'الأولى', dueDate: '2026-12-13'}),
      makeTask({id: 't-2', title: 'الثانية', dueDate: '2026-12-16'}),
    ];

    const swapped = buildPriorityPlan({
      tasks,
      subjects,
      lessons: [],
      today: '2026-12-13',
      preferredCurrentTaskId: 't-2',
    });
    expect(swapped.isManuallySwapped).toBe(true);
    expect(swapped.currentTask?.task.id).toBe('t-2');
    expect(swapped.nextTask?.task.id).toBe('t-1');

    const fallback = buildPriorityPlan({
      tasks,
      subjects,
      lessons: [],
      today: '2026-12-13',
      preferredCurrentTaskId: 'non-existent',
    });
    expect(fallback.isManuallySwapped).toBe(false);
    expect(fallback.currentTask?.task.id).toBe('t-1');
  });

  it('يحمي من الحلقات الدائرية في الدروس السابقة وينتهي بترتيب مستقر', () => {
    const subjects = [makeSubject('sub-1', 'الرياضيات')];
    const lessons = [
      makeLesson({
        id: 'les-a',
        subjectId: 'sub-1',
        title: 'أ',
        prerequisiteLessonIds: ['les-b'],
      }),
      makeLesson({
        id: 'les-b',
        subjectId: 'sub-1',
        title: 'ب',
        prerequisiteLessonIds: ['les-a'],
      }),
    ];
    const plan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-a',
          title: 'مهمة أ',
          subjectId: 'sub-1',
          lessonId: 'les-a',
          dueDate: '2026-12-13',
        }),
        makeTask({
          id: 't-b',
          title: 'مهمة ب',
          subjectId: 'sub-1',
          lessonId: 'les-b',
          dueDate: '2026-12-16',
        }),
      ],
      subjects,
      lessons,
      today: '2026-12-13',
    });

    expect(plan.rankedTasks.map((r) => r.task.id)).toEqual(['t-a', 't-b']);
  });

  it('يكشف مستويات التراكم (هادئ / بسيط / يحتاج انتباهًا) ويحسب الهدف الأسبوعي من الدقائق التقديرية للمهام المكتملة فقط', () => {
    expect(detectBacklog([], '2026-12-13').level).toBe('calm');

    expect(
      detectBacklog(
        [makeTask({id: 't-1', title: 'متأخرة', dueDate: '2026-12-12'})],
        '2026-12-13',
      ).level,
    ).toBe('mild');

    const attention = detectBacklog(
      [
        makeTask({id: 't-1', title: '1', dueDate: '2026-12-12'}),
        makeTask({id: 't-2', title: '2', dueDate: '2026-12-11'}),
        makeTask({id: 't-3', title: '3', dueDate: '2026-12-10'}),
      ],
      '2026-12-13',
    );
    expect(attention.level).toBe('attention');
    expect(attention.overdueCount).toBe(3);

    // عند اكتمال الهدف الأسبوعي (ساعتان = 120 دقيقة)، تصبح نقاط الهدف الأسبوعي 0
    const goalMetPlan = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-done',
          title: 'مكتملة هذا الأسبوع',
          status: 'completed',
          estimatedMinutes: 120,
          completedAt: '2026-12-12T14:00:00.000Z',
        }),
        makeTask({
          id: 't-open',
          title: 'مفتوحة',
          dueDate: '2026-12-16',
        }),
      ],
      subjects: [],
      lessons: [],
      today: '2026-12-13',
      weeklyGoalHours: 2,
    });
    expect(goalMetPlan.completedMinutesThisWeek).toBe(120);
    expect(goalMetPlan.weeklyGoalRemaining).toBe(false);
    expect(goalMetPlan.currentTask?.breakdown.weeklyGoal).toBe(0);
  });

  it('يحسب تنبيه فرق الأولوية عند التبديل اليدوي: يظهر للامتحان العاجل أو فرق نقاط كبير ويختفي عند الفرق الصغير أو دون تبديل', () => {
    const subjects = [
      makeSubject('sub-phys', 'الفيزياء'),
      makeSubject('sub-arab', 'العربي'),
    ];
    const tasks = [
      makeTask({
        id: 't-exam',
        title: 'امتحان الفيزياء',
        type: 'exam',
        subjectId: 'sub-phys',
        dueDate: '2026-12-19', // بعد 3 أيام
      }),
      makeTask({
        id: 't-hw-heavy',
        title: 'واجب عربي متأخر جدًا',
        type: 'homework',
        subjectId: 'sub-arab',
        dueDate: '2026-12-10', // نقاطه أعلى لكنه ليس امتحانًا عاجلًا
        deferCount: 3,
      }),
      makeTask({
        id: 't-hw-2',
        title: 'واجب عربي 2',
        subjectId: 'sub-arab',
        dueDate: '2026-12-10',
      }),
      makeTask({
        id: 't-hw-3',
        title: 'واجب عربي 3',
        subjectId: 'sub-arab',
        dueDate: '2026-12-10',
      }),
    ];

    const noSwap = buildPriorityPlan({
      tasks,
      subjects,
      lessons: [],
      today: '2026-12-16',
    });
    expect(noSwap.swapWarning).toBeNull();

    // التبديل عن امتحان عاجل يظهر التنبيه حتى لو كانت المهمة المختارة أعلى نقاطًا
    const urgentSwap = buildPriorityPlan({
      tasks,
      subjects,
      lessons: [],
      today: '2026-12-16',
      preferredCurrentTaskId: 't-hw-heavy',
    });
    expect(urgentSwap.swapWarning?.reason).toBe('urgent_exam');
    expect(urgentSwap.swapWarning?.message).toBe(
      'تنبيه: امتحان الفيزياء باقي عليه 3 أيام وهو الأهم حاليًا. تقدر تكمل بهذه المهمة، لكن خلّي بالك من موعد الامتحان.',
    );

    // فرق نقاط صغير (17 مقابل 11 -> 6 < 15) -> لا يظهر تنبيه
    const smallGapSwap = buildPriorityPlan({
      tasks: [
        makeTask({id: 't-today', title: 'مهمة اليوم', dueDate: '2026-12-16'}),
        makeTask({id: 't-tomorrow', title: 'مهمة الغد', dueDate: '2026-12-17'}),
      ],
      subjects: [],
      lessons: [],
      today: '2026-12-16',
      preferredCurrentTaskId: 't-tomorrow',
    });
    expect(
      (smallGapSwap.suggestedCurrentTask?.score ?? 0) -
        (smallGapSwap.currentTask?.score ?? 0),
    ).toBeLessThan(SWAP_PRIORITY_GAP_WARNING_THRESHOLD);
    expect(smallGapSwap.swapWarning).toBeNull();

    // فرق نقاط كبير بين مهمتين غير امتحانيتين (>= 15) -> يظهر تنبيه large_score_gap
    const largeGapSwap = buildPriorityPlan({
      tasks: [
        makeTask({
          id: 't-overdue',
          title: 'واجب متأخر',
          type: 'homework',
          dueDate: '2026-12-14', // 12 + 6 + 5 = 23
        }),
        makeTask({
          id: 't-next-week',
          title: 'مهمة الأسبوع القادم',
          dueDate: '2026-12-25', // 6 فقط -> فرق 17
        }),
      ],
      subjects: [],
      lessons: [],
      today: '2026-12-16',
      preferredCurrentTaskId: 't-next-week',
    });
    expect(largeGapSwap.swapWarning?.reason).toBe('large_score_gap');
    expect(largeGapSwap.swapWarning?.scoreDifference).toBe(17);
    expect(largeGapSwap.swapWarning?.message).toContain('واجب متأخر');
    expect(largeGapSwap.swapWarning?.message).toContain('فات موعده بيومين');
  });
});
