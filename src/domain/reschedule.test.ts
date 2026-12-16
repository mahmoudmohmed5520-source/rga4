import {describe, expect, it} from 'vitest';
import {type DateOnlyString} from '@/src/domain/cairoCalendar';
import {type LessonRecord, type SubjectRecord} from '@/src/domain/curriculum';
import {type PlanningTaskInput} from '@/src/domain/planning';
import {
  DEFAULT_DAILY_TARGET_MINUTES,
  DEFAULT_TASK_ESTIMATED_MINUTES,
  MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY,
} from '@/src/domain/planningConfig';
import {buildReschedulePlan} from '@/src/domain/reschedule';

// الأربعاء 2026-12-16 (الأسبوع المصري الافتراضي: السبت 2026-12-12 → الجمعة 2026-12-18)
const TODAY: DateOnlyString = '2026-12-16';

const SUBJECTS: SubjectRecord[] = [
  {
    id: 'phys',
    name: 'الفيزياء',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'chem',
    name: 'الكيمياء',
    createdAt: '2026-12-01T10:01:00.000Z',
    updatedAt: '2026-12-01T10:01:00.000Z',
  },
];

const LESSONS: LessonRecord[] = [];

function makeTask(
  overrides: Partial<PlanningTaskInput> & Pick<PlanningTaskInput, 'id' | 'title'>,
): PlanningTaskInput {
  return {
    type: 'task',
    status: 'pending',
    deferCount: 0,
    createdAt: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

describe('محرك التعامل مع التأخير وإعادة الجدولة (المهمة 8ب)', () => {
  it('يعيد hasProposal=false عند عدم وجود مهام متأخرة (مع تجاهل المكتملة والمستقبلية وبلا موعد)', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      tasks: [
        makeTask({id: 't1', title: 'مهمة اليوم', dueDate: '2026-12-16'}),
        makeTask({id: 't2', title: 'مهمة الغد', dueDate: '2026-12-17'}),
        makeTask({
          id: 't3',
          title: 'مهمة قديمة مكتملة',
          dueDate: '2026-12-10',
          status: 'completed',
        }),
        makeTask({id: 't4', title: 'مهمة بلا موعد'}),
        makeTask({id: 't5', title: 'مهمة بتاريخ فارغ', dueDate: ''}),
      ],
    });

    expect(plan.hasProposal).toBe(false);
    expect(plan.moves).toHaveLength(0);
    expect(plan.overdueExams).toHaveLength(0);
    expect(plan.dailyTargetMinutes).toBe(DEFAULT_DAILY_TARGET_MINUTES);
    expect(plan.usedDefaultDailyTarget).toBe(true);
  });

  it('يختار وضع الموافقة السريعة لمهمة متأخرة واحدة داخل الأسبوع الحالي دون امتحان عاجل ويسجل إزالة الساعة القديمة', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 120,
      tasks: [
        makeTask({
          id: 't1',
          title: 'واجب الفيزياء المتأخر',
          type: 'homework',
          subjectId: 'phys',
          dueDate: '2026-12-14',
          dueTime: '17:30',
          estimatedMinutes: 45,
          deferCount: 0,
        }),
      ],
    });

    expect(plan.hasProposal).toBe(true);
    expect(plan.mode).toBe('quick');
    expect(plan.usedDefaultDailyTarget).toBe(false);
    expect(plan.moves).toHaveLength(1);
    expect(plan.moves[0]).toMatchObject({
      taskId: 't1',
      fromDate: '2026-12-14',
      toDate: '2026-12-16',
      previousTime: '17:30',
      clearedPreviousTime: true,
      estimatedMinutes: 45,
      usedDefaultDuration: false,
      daysOverdue: 2,
      isNextWeek: false,
      exceedsDailyCapacity: false,
    });
    // البنود الخمسة للتبرير موجودة حتى في الوضع السريع عند توسيع التفاصيل
    expect(plan.explanation.problem.length).toBeGreaterThan(0);
    expect(plan.explanation.proposedChange.length).toBeGreaterThan(0);
    expect(plan.explanation.reason.length).toBeGreaterThan(0);
    expect(plan.explanation.affectedTasks).toContain('واجب الفيزياء المتأخر');
    expect(plan.explanation.weeklyImpact.length).toBeGreaterThan(0);
  });

  it('يقسّم 3 مهام متأخرة من نفس المادة بحد أقصى مهمتين يوميًا (2 اليوم + 1 غدًا) ويعرض الوضع الكامل', () => {
    expect(MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY).toBe(2);

    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 180,
      tasks: [
        makeTask({
          id: 'p1',
          title: 'فيزياء 1',
          subjectId: 'phys',
          dueDate: '2026-12-13',
          estimatedMinutes: 30,
          createdAt: '2026-12-10T10:00:00.000Z',
        }),
        makeTask({
          id: 'p2',
          title: 'فيزياء 2',
          subjectId: 'phys',
          dueDate: '2026-12-14',
          estimatedMinutes: 30,
          createdAt: '2026-12-10T10:01:00.000Z',
        }),
        makeTask({
          id: 'p3',
          title: 'فيزياء 3',
          subjectId: 'phys',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
          createdAt: '2026-12-10T10:02:00.000Z',
        }),
      ],
    });

    expect(plan.mode).toBe('full');
    expect(plan.moves).toHaveLength(3);
    const todayMoves = plan.moves.filter((m) => m.toDate === '2026-12-16');
    const tomorrowMoves = plan.moves.filter((m) => m.toDate === '2026-12-17');
    expect(todayMoves).toHaveLength(2);
    expect(tomorrowMoves).toHaveLength(1);
    expect(plan.moves.every((m) => !m.relaxedSameSubjectCap)).toBe(true);
  });

  it('لا يطبق حد نفس المادة على المهام العامة بلا مادة', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 180,
      tasks: [
        makeTask({id: 'g1', title: 'عامة 1', dueDate: '2026-12-13', estimatedMinutes: 30}),
        makeTask({id: 'g2', title: 'عامة 2', dueDate: '2026-12-14', estimatedMinutes: 30}),
        makeTask({id: 'g3', title: 'عامة 3', dueDate: '2026-12-15', estimatedMinutes: 30}),
      ],
    });

    expect(plan.moves.every((m) => m.toDate === '2026-12-16')).toBe(true);
  });

  it('لا يخصم مدة الحصص المتكررة ويعتمد فقط على الهدف اليومي مطروحًا منه المهام القائمة والمَنقولة', () => {
    // هدف يومي 120 دقيقة، مهمة قائمة اليوم 60 دقيقة -> متبقي 60 دقيقة بالضبط لمهمتين (30 + 30)
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 120,
      tasks: [
        makeTask({
          id: 'existing',
          title: 'مهمة قائمة اليوم',
          dueDate: '2026-12-16',
          estimatedMinutes: 60,
        }),
        makeTask({
          id: 'ov1',
          title: 'متأخرة 1',
          subjectId: 'phys',
          dueDate: '2026-12-14',
          // بدون estimatedMinutes -> افتراضي 30 دقيقة
        }),
        makeTask({
          id: 'ov2',
          title: 'متأخرة 2',
          subjectId: 'chem',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
        }),
        makeTask({
          id: 'ov3',
          title: 'متأخرة 3',
          subjectId: 'phys',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
        }),
      ],
    });

    const todayMoves = plan.moves.filter((m) => m.toDate === '2026-12-16');
    const tomorrowMoves = plan.moves.filter((m) => m.toDate === '2026-12-17');
    expect(todayMoves).toHaveLength(2);
    expect(tomorrowMoves).toHaveLength(1);
    const defaultMove = plan.moves.find((m) => m.taskId === 'ov1')!;
    expect(defaultMove.estimatedMinutes).toBe(DEFAULT_TASK_ESTIMATED_MINUTES);
    expect(defaultMove.usedDefaultDuration).toBe(true);
    expect(plan.explanation.reason).toContain('دون خصم مدة الحصص المتكررة');
  });

  it('يحمي يوم الامتحان العاجل (<= 3 أيام) من مهام المواد الأخرى ويسمح بمهمة من نفس المادة ويفعّل الوضع الكامل', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 120,
      tasks: [
        makeTask({
          id: 'exam-today',
          title: 'امتحان الفيزياء اليوم',
          type: 'exam',
          subjectId: 'phys',
          dueDate: '2026-12-16',
          estimatedMinutes: 60,
        }),
        makeTask({
          id: 'ov-phys',
          title: 'مراجعة فيزياء متأخرة',
          subjectId: 'phys',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
        }),
        makeTask({
          id: 'ov-chem',
          title: 'واجب كيمياء متأخر',
          type: 'homework',
          subjectId: 'chem',
          dueDate: '2026-12-14',
          estimatedMinutes: 30,
        }),
        makeTask({
          id: 'ov-general',
          title: 'مهمة عامة متأخرة',
          dueDate: '2026-12-14',
          estimatedMinutes: 30,
        }),
      ],
    });

    expect(plan.hasUrgentExamConflict).toBe(true);
    expect(plan.mode).toBe('full');
    expect(plan.avoidedUrgentExamDays).toContain('2026-12-16');

    const physMove = plan.moves.find((m) => m.taskId === 'ov-phys')!;
    const chemMove = plan.moves.find((m) => m.taskId === 'ov-chem')!;
    const generalMove = plan.moves.find((m) => m.taskId === 'ov-general')!;
    expect(physMove.toDate).toBe('2026-12-16');
    expect(chemMove.toDate).toBe('2026-12-17');
    expect(generalMove.toDate).toBe('2026-12-17');
  });

  it('يرحّل المهمة إلى بداية الأسبوع القادم (السبت) عند امتلاء بقية الأسبوع الحالي ويحوّل العرض إلى الوضع الكامل', () => {
    const plan = buildReschedulePlan({
      today: TODAY, // الأربعاء 2026-12-16، نهاية الأسبوع الجمعة 2026-12-18، بداية التالي السبت 2026-12-19
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 60,
      tasks: [
        makeTask({id: 'w', title: 'أربعاء ممتلئ', dueDate: '2026-12-16', estimatedMinutes: 60}),
        makeTask({id: 'th', title: 'خميس ممتلئ', dueDate: '2026-12-17', estimatedMinutes: 60}),
        makeTask({id: 'f', title: 'جمعة ممتلئ', dueDate: '2026-12-18', estimatedMinutes: 60}),
        makeTask({id: 'ov', title: 'مهمة متأخرة وحيدة', dueDate: '2026-12-14', estimatedMinutes: 30}),
      ],
    });

    expect(plan.mode).toBe('full');
    expect(plan.hasNextWeekMoves).toBe(true);
    expect(plan.moves[0].toDate).toBe('2026-12-19');
    expect(plan.moves[0].isNextWeek).toBe(true);
    expect(plan.explanation.weeklyImpact).toContain('الأسبوع القادم');
  });

  it('يحترم weekStartDay المخصص عند تحديد حدود الأسبوع الحالي', () => {
    // الأربعاء 2026-12-16؛ عند بداية الأسبوع الاثنين (1)، ينتهي الأسبوع الأحد 2026-12-20
    const plan = buildReschedulePlan({
      today: TODAY,
      weekStartDay: 1,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 60,
      tasks: [
        makeTask({id: 'w', title: 'أربعاء', dueDate: '2026-12-16', estimatedMinutes: 60}),
        makeTask({id: 'th', title: 'خميس', dueDate: '2026-12-17', estimatedMinutes: 60}),
        makeTask({id: 'f', title: 'جمعة', dueDate: '2026-12-18', estimatedMinutes: 60}),
        makeTask({id: 'ov', title: 'مهمة متأخرة', dueDate: '2026-12-14', estimatedMinutes: 30}),
      ],
    });

    // السبت 2026-12-19 يقع داخل الأسبوع الذي يبدأ الاثنين وينتهي الأحد!
    expect(plan.moves[0].toDate).toBe('2026-12-19');
    expect(plan.moves[0].isNextWeek).toBe(false);
    expect(plan.mode).toBe('quick');
  });

  it('لا ينقل الامتحان المتأخر أبدًا ويعرض وضع exams-only عند وجود امتحان متأخر فقط', () => {
    const examsOnly = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      tasks: [
        makeTask({
          id: 'ex-late',
          title: 'امتحان الكيمياء الفائت',
          type: 'exam',
          subjectId: 'chem',
          dueDate: '2026-12-12',
        }),
      ],
    });

    expect(examsOnly.hasProposal).toBe(true);
    expect(examsOnly.mode).toBe('exams-only');
    expect(examsOnly.moves).toHaveLength(0);
    expect(examsOnly.overdueExams).toHaveLength(1);
    expect(examsOnly.overdueExams[0]).toMatchObject({
      taskId: 'ex-late',
      dueDate: '2026-12-12',
      daysOverdue: 4,
    });

    // وجود امتحان متأخر + مهمة متأخرة واحدة -> وضع كامل ولا يُنقل الامتحان
    const mixed = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      tasks: [
        makeTask({
          id: 'ex-late',
          title: 'امتحان الكيمياء الفائت',
          type: 'exam',
          subjectId: 'chem',
          dueDate: '2026-12-12',
        }),
        makeTask({
          id: 't-late',
          title: 'واجب متأخر',
          type: 'homework',
          subjectId: 'phys',
          dueDate: '2026-12-14',
        }),
      ],
    });

    expect(mixed.mode).toBe('full');
    expect(mixed.moves.map((m) => m.taskId)).toEqual(['t-late']);
    expect(mixed.overdueExams.map((e) => e.taskId)).toEqual(['ex-late']);
  });

  it('يضمن عدم ضياع أي مهمة حتى لو تجاوزت السعة اليومية ويوسمها exceedsDailyCapacity', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 60,
      tasks: [
        makeTask({
          id: 'busy-today',
          title: 'مهمة اليوم',
          dueDate: '2026-12-16',
          estimatedMinutes: 30,
        }),
        makeTask({
          id: 'huge',
          title: 'مراجعة شاملة طويلة',
          dueDate: '2026-12-13',
          estimatedMinutes: 180,
        }),
      ],
    });

    expect(plan.moves).toHaveLength(1);
    expect(plan.moves[0].taskId).toBe('huge');
    // أخف يوم متاح هو الغد 2026-12-17 (متبقي 60 مقابل 30 اليوم)
    expect(plan.moves[0].toDate).toBe('2026-12-17');
    expect(plan.moves[0].exceedsDailyCapacity).toBe(true);
    expect(plan.hasCapacityOverflow).toBe(true);
    expect(plan.explanation.weeklyImpact).toContain('حتى لا تضيع أي مهمة');
  });

  it('يرتّب المهام المتأخرة وفق أولويات المهمة 8أ (الأعلى أولوية يأخذ اليوم الأسبق)', () => {
    const plan = buildReschedulePlan({
      today: TODAY,
      subjects: SUBJECTS,
      lessons: LESSONS,
      dailyTargetMinutes: 30,
      tasks: [
        makeTask({
          id: 'low',
          title: 'مهمة غير مؤجلة',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
          deferCount: 0,
        }),
        makeTask({
          id: 'high',
          title: 'مهمة مؤجلة مرتين',
          dueDate: '2026-12-15',
          estimatedMinutes: 30,
          deferCount: 2,
          status: 'deferred',
        }),
      ],
    });

    expect(plan.moves[0].taskId).toBe('high');
    expect(plan.moves[0].toDate).toBe('2026-12-16');
    expect(plan.moves[1].taskId).toBe('low');
    expect(plan.moves[1].toDate).toBe('2026-12-17');
  });
});
