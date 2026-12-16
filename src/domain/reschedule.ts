import {
  addDays,
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  diffDays,
  formatArabicShortDate,
  getEgyptianDayName,
  getWeekRange,
  isValidDateOnly,
  type DateOnlyString,
  type StandardWeekdayIndex,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {type LessonRecord, type SubjectRecord} from '@/src/domain/curriculum';
import {
  buildPriorityPlan,
  type PlanningTaskInput,
  type RankedPriorityTask,
} from '@/src/domain/planning';
import {
  DEFAULT_DAILY_TARGET_MINUTES,
  DEFAULT_TASK_ESTIMATED_MINUTES,
  MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY,
  RESCHEDULE_LOOKAHEAD_DAYS,
  URGENT_EXAM_DAYS_THRESHOLD,
} from '@/src/domain/planningConfig';
import {AR_STRINGS} from '@/src/i18n/ar';

/**
 * محرك التعامل مع التأخير وإعادة الجدولة المقترحة (المهمة 8ب).
 * دوال نقية بالكامل دون أي اعتماد على React أو IndexedDB أو سجلات الأداء.
 *
 * القرارات الثمانية المعتمدة:
 * 1. عرض موافقة سريع (مهمة واحدة داخل الأسبوع بلا امتحان عاجل أو امتحان متأخر) أو كامل.
 * 2. حد أقصى مهمتان منقولتان يوميًا من نفس المادة (يُرخَّى فقط في التمريرة الثانية عند الضيق).
 * 3. عدّاد التأجيل deferCount لا يزيد عند الموافقة على النقل المقترح.
 * 4. عدم خصم مدة الحصص الأسبوعية المتكررة من السعة اليومية.
 * 5. دعم التراجع (تُحفظ لقطة المواعيد السابقة في طبقة الواجهة للجلسة فقط).
 * 6. إغلاق البطاقة لبقية اليوم (يُحفظ في appSettings في طبقة التخزين).
 * 7. الامتحان المتأخر لا يُنقل أبدًا، ويوم الامتحان العاجل (<= 3 أيام) محمي من مواد أخرى.
 * 8. المهمة بلا موعد لا تُعتبر متأخرة أبدًا.
 */

export type RescheduleApprovalMode = 'quick' | 'full' | 'exams-only';

export interface RescheduleMove {
  taskId: string;
  title: string;
  type: Exclude<PlanningTaskInput['type'], 'exam'>;
  subjectId?: string;
  subjectName: string | null;
  fromDate: DateOnlyString;
  previousTime?: TimeOnlyString;
  clearedPreviousTime: boolean;
  toDate: DateOnlyString;
  estimatedMinutes: number;
  usedDefaultDuration: boolean;
  daysOverdue: number;
  priorityScore: number;
  isNextWeek: boolean;
  exceedsDailyCapacity: boolean;
  relaxedSameSubjectCap: boolean;
}

export interface OverdueExamAlert {
  taskId: string;
  title: string;
  subjectId?: string;
  subjectName: string | null;
  dueDate: DateOnlyString;
  daysOverdue: number;
}

export interface RescheduleDayLoad {
  date: DateOnlyString;
  existingMinutes: number;
  movedMinutes: number;
  movedCount: number;
  totalMinutes: number;
  dailyTargetMinutes: number;
  remainingMinutes: number;
  isNextWeek: boolean;
}

export interface RescheduleExplanation {
  problem: string;
  proposedChange: string;
  reason: string;
  affectedTasks: string;
  weeklyImpact: string;
}

export interface BuildReschedulePlanInput {
  tasks: readonly PlanningTaskInput[];
  subjects: readonly SubjectRecord[];
  lessons: readonly LessonRecord[];
  today: DateOnlyString;
  timeZone?: string;
  weekStartDay?: StandardWeekdayIndex;
  dailyTargetMinutes?: number;
  weeklyGoalHours?: number;
}

export interface ReschedulePlanResult {
  hasProposal: boolean;
  mode: RescheduleApprovalMode;
  moves: RescheduleMove[];
  overdueExams: OverdueExamAlert[];
  dayLoads: RescheduleDayLoad[];
  dailyTargetMinutes: number;
  usedDefaultDailyTarget: boolean;
  hasNextWeekMoves: boolean;
  hasUrgentExamConflict: boolean;
  hasCapacityOverflow: boolean;
  avoidedUrgentExamDays: DateOnlyString[];
  explanation: RescheduleExplanation;
}

function getValidDueDate(task: PlanningTaskInput): DateOnlyString | null {
  if (!task.dueDate || typeof task.dueDate !== 'string') {
    return null;
  }
  const trimmed = task.dueDate.trim();
  if (!trimmed || !isValidDateOnly(trimmed)) {
    return null;
  }
  return trimmed;
}

function getTaskEffectiveMinutes(task: PlanningTaskInput): {
  minutes: number;
  usedDefault: boolean;
} {
  if (
    typeof task.estimatedMinutes === 'number' &&
    Number.isFinite(task.estimatedMinutes) &&
    task.estimatedMinutes > 0
  ) {
    return {
      minutes: Math.round(task.estimatedMinutes),
      usedDefault: false,
    };
  }
  return {
    minutes: DEFAULT_TASK_ESTIMATED_MINUTES,
    usedDefault: true,
  };
}

function resolveDailyTargetMinutes(value: number | undefined): {
  minutes: number;
  usedDefault: boolean;
} {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return {
      minutes: Math.floor(value),
      usedDefault: false,
    };
  }
  return {
    minutes: DEFAULT_DAILY_TARGET_MINUTES,
    usedDefault: true,
  };
}

function formatDayShortLabel(
  date: DateOnlyString,
  today: DateOnlyString,
): string {
  const base = `${getEgyptianDayName(date)} ${formatArabicShortDate(date)}`;
  return date === today ? `${AR_STRINGS.common.today} (${base})` : base;
}

/**
 * يبني خطة إعادة جدولة مقترحة للمهام والواجبات المتأخرة غير المكتملة،
 * دون لمس الامتحانات المتأخرة أو المهام بلا موعد، وبضمان عدم ضياع أي مهمة.
 */
export function buildReschedulePlan(
  input: BuildReschedulePlanInput,
): ReschedulePlanResult {
  const {
    tasks,
    subjects,
    lessons,
    today,
    timeZone = DEFAULT_TIME_ZONE,
    weekStartDay = DEFAULT_WEEK_START_DAY,
    weeklyGoalHours,
  } = input;

  const {
    minutes: dailyTargetMinutes,
    usedDefault: usedDefaultDailyTarget,
  } = resolveDailyTargetMinutes(input.dailyTargetMinutes);

  const currentWeekRange = getWeekRange(today, weekStartDay);

  const subjectsById = new Map<string, SubjectRecord>();
  for (const subject of subjects) {
    subjectsById.set(subject.id, subject);
  }

  const overdueMovableIds = new Set<string>();
  const overdueExamsRaw: Array<{
    alert: OverdueExamAlert;
    createdAt: string;
  }> = [];
  const existingMinutesByDate = new Map<DateOnlyString, number>();
  const urgentExamSubjectsByDate = new Map<DateOnlyString, Set<string | null>>();
  let upcomingUrgentExamCount = 0;

  for (const task of tasks) {
    if (task.status === 'completed') {
      continue;
    }

    const dueDate = getValidDueDate(task);
    // القرار 8: المهمة بلا موعد لا تُعتبر متأخرة أبدًا ولا تدخل في السعة اليومية
    if (dueDate === null) {
      continue;
    }

    const delta = diffDays(today, dueDate);
    if (delta < 0) {
      // القرار 7: الامتحان المتأخر لا يُنقل أبدًا
      if (task.type === 'exam') {
        overdueExamsRaw.push({
          alert: {
            taskId: task.id,
            title: task.title,
            subjectId: task.subjectId,
            subjectName: task.subjectId
              ? (subjectsById.get(task.subjectId)?.name ?? null)
              : null,
            dueDate,
            daysOverdue: Math.abs(delta),
          },
          createdAt: task.createdAt,
        });
      } else {
        overdueMovableIds.add(task.id);
      }
      continue;
    }

    // مهام غير مكتملة مؤرخة اليوم أو لاحقًا تُحتسب ضمن الحمل اليومي الموجود
    const {minutes} = getTaskEffectiveMinutes(task);
    existingMinutesByDate.set(
      dueDate,
      (existingMinutesByDate.get(dueDate) ?? 0) + minutes,
    );

    if (task.type === 'exam' && delta <= URGENT_EXAM_DAYS_THRESHOLD) {
      upcomingUrgentExamCount += 1;
      let subjectSet = urgentExamSubjectsByDate.get(dueDate);
      if (!subjectSet) {
        subjectSet = new Set<string | null>();
        urgentExamSubjectsByDate.set(dueDate, subjectSet);
      }
      subjectSet.add(task.subjectId ?? null);
    }
  }

  overdueExamsRaw.sort((a, b) => {
    const dateCompare = a.alert.dueDate.localeCompare(b.alert.dueDate);
    if (dateCompare !== 0) return dateCompare;
    const createdCompare = a.createdAt.localeCompare(b.createdAt);
    if (createdCompare !== 0) return createdCompare;
    return a.alert.taskId.localeCompare(b.alert.taskId);
  });
  const overdueExams = overdueExamsRaw.map((entry) => entry.alert);

  // لا توجد مهام متأخرة ولا امتحانات متأخرة
  if (overdueMovableIds.size === 0 && overdueExams.length === 0) {
    return {
      hasProposal: false,
      mode: 'quick',
      moves: [],
      overdueExams: [],
      dayLoads: [],
      dailyTargetMinutes,
      usedDefaultDailyTarget,
      hasNextWeekMoves: false,
      hasUrgentExamConflict: false,
      hasCapacityOverflow: false,
      avoidedUrgentExamDays: [],
      explanation: {
        problem: '',
        proposedChange: '',
        reason: '',
        affectedTasks: '',
        weeklyImpact: '',
      },
    };
  }

  // ترتيب المهام المتأخرة القابلة للنقل وفق محرك أولويات المهمة 8أ
  let orderedOverdueRanked: RankedPriorityTask[] = [];
  if (overdueMovableIds.size > 0) {
    const priorityPlan = buildPriorityPlan({
      tasks,
      subjects,
      lessons,
      today,
      timeZone,
      weekStartDay,
      weeklyGoalHours,
    });
    orderedOverdueRanked = priorityPlan.rankedTasks.filter((item) =>
      overdueMovableIds.has(item.task.id),
    );
  }

  const candidateDates: DateOnlyString[] = [];
  for (let offset = 0; offset < RESCHEDULE_LOOKAHEAD_DAYS; offset += 1) {
    candidateDates.push(addDays(today, offset));
  }

  const movedMinutesByDate = new Map<DateOnlyString, number>();
  const movedCountByDate = new Map<DateOnlyString, number>();
  const movedBySubjectOnDate = new Map<DateOnlyString, Map<string, number>>();
  const avoidedUrgentExamDaysSet = new Set<DateOnlyString>();

  const getRemainingMinutes = (date: DateOnlyString): number =>
    dailyTargetMinutes -
    (existingMinutesByDate.get(date) ?? 0) -
    (movedMinutesByDate.get(date) ?? 0);

  const isProtectedExamDayForTask = (
    date: DateOnlyString,
    task: PlanningTaskInput,
  ): boolean => {
    const examSubjects = urgentExamSubjectsByDate.get(date);
    if (!examSubjects || examSubjects.size === 0) {
      return false;
    }
    if (!task.subjectId) {
      return true;
    }
    return !examSubjects.has(task.subjectId);
  };

  const hitsSameSubjectCap = (
    date: DateOnlyString,
    task: PlanningTaskInput,
  ): boolean => {
    if (!task.subjectId) {
      return false;
    }
    const count = movedBySubjectOnDate.get(date)?.get(task.subjectId) ?? 0;
    return count >= MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY;
  };

  const moves: RescheduleMove[] = [];
  let anyRelaxedSameSubjectCap = false;

  for (const ranked of orderedOverdueRanked) {
    const {task} = ranked;
    if (task.type === 'exam') {
      continue;
    }
    const fromDate = getValidDueDate(task);
    if (fromDate === null) {
      continue;
    }

    const {minutes, usedDefault: usedDefaultDuration} =
      getTaskEffectiveMinutes(task);

    let chosenDate: DateOnlyString | null = null;
    let relaxedSameSubjectCap = false;
    let exceedsDailyCapacity = false;
    const skippedExamDaysDuringPass1: DateOnlyString[] = [];

    // التمريرة 1: سعة كافية + ليس يوم امتحان عاجل لمادة أخرى + احترام حد نفس المادة يوميًا
    for (const date of candidateDates) {
      if (isProtectedExamDayForTask(date, task)) {
        skippedExamDaysDuringPass1.push(date);
        continue;
      }
      if (hitsSameSubjectCap(date, task)) {
        continue;
      }
      if (getRemainingMinutes(date) >= minutes) {
        chosenDate = date;
        break;
      }
    }

    // التمريرة 2: ترخية حد نفس المادة فقط مع إبقاء السعة وحماية يوم الامتحان العاجل
    if (chosenDate === null) {
      for (const date of candidateDates) {
        if (isProtectedExamDayForTask(date, task)) {
          continue;
        }
        if (getRemainingMinutes(date) >= minutes) {
          chosenDate = date;
          relaxedSameSubjectCap = true;
          anyRelaxedSameSubjectCap = true;
          break;
        }
      }
    }

    // التمريرة 3: ضمان عدم ضياع أي مهمة — اختيار أخف يوم متاح (الأسبق عند التساوي)
    if (chosenDate === null) {
      const nonProtectedDates = candidateDates.filter(
        (date) => !isProtectedExamDayForTask(date, task),
      );
      const pool =
        nonProtectedDates.length > 0 ? nonProtectedDates : candidateDates;

      let bestDate = pool[0];
      let bestRemaining = getRemainingMinutes(bestDate);
      for (let i = 1; i < pool.length; i += 1) {
        const candidate = pool[i];
        const remaining = getRemainingMinutes(candidate);
        if (remaining > bestRemaining) {
          bestDate = candidate;
          bestRemaining = remaining;
        }
      }

      chosenDate = bestDate;
      exceedsDailyCapacity = bestRemaining < minutes;
      if (hitsSameSubjectCap(chosenDate, task)) {
        relaxedSameSubjectCap = true;
        anyRelaxedSameSubjectCap = true;
      }
    }

    for (const skippedDate of skippedExamDaysDuringPass1) {
      if (skippedDate < chosenDate) {
        avoidedUrgentExamDaysSet.add(skippedDate);
      }
    }

    movedMinutesByDate.set(
      chosenDate,
      (movedMinutesByDate.get(chosenDate) ?? 0) + minutes,
    );
    movedCountByDate.set(
      chosenDate,
      (movedCountByDate.get(chosenDate) ?? 0) + 1,
    );
    if (task.subjectId) {
      let subjectCounts = movedBySubjectOnDate.get(chosenDate);
      if (!subjectCounts) {
        subjectCounts = new Map<string, number>();
        movedBySubjectOnDate.set(chosenDate, subjectCounts);
      }
      subjectCounts.set(
        task.subjectId,
        (subjectCounts.get(task.subjectId) ?? 0) + 1,
      );
    }

    moves.push({
      taskId: task.id,
      title: task.title,
      type: task.type,
      subjectId: task.subjectId,
      subjectName: ranked.subjectName,
      fromDate,
      previousTime: task.dueTime,
      clearedPreviousTime: Boolean(task.dueTime),
      toDate: chosenDate,
      estimatedMinutes: minutes,
      usedDefaultDuration,
      daysOverdue: Math.abs(diffDays(today, fromDate)),
      priorityScore: ranked.score,
      isNextWeek: chosenDate > currentWeekRange.end,
      exceedsDailyCapacity,
      relaxedSameSubjectCap,
    });
  }

  const nextWeekMoves = moves.filter((move) => move.isNextWeek);
  const hasNextWeekMoves = nextWeekMoves.length > 0;
  const hasCapacityOverflow = moves.some((move) => move.exceedsDailyCapacity);
  const hasUrgentExamConflict =
    moves.length > 0 && upcomingUrgentExamCount > 0;
  const avoidedUrgentExamDays = Array.from(avoidedUrgentExamDaysSet).sort();

  const touchedDatesSet = new Set<DateOnlyString>();
  for (const move of moves) {
    touchedDatesSet.add(move.toDate);
  }
  const touchedDates = Array.from(touchedDatesSet).sort();
  const dayLoads: RescheduleDayLoad[] = touchedDates.map((date) => {
    const existingMinutes = existingMinutesByDate.get(date) ?? 0;
    const movedMinutes = movedMinutesByDate.get(date) ?? 0;
    const totalMinutes = existingMinutes + movedMinutes;
    return {
      date,
      existingMinutes,
      movedMinutes,
      movedCount: movedCountByDate.get(date) ?? 0,
      totalMinutes,
      dailyTargetMinutes,
      remainingMinutes: dailyTargetMinutes - totalMinutes,
      isNextWeek: date > currentWeekRange.end,
    };
  });

  // القرار 1: وضع الموافقة السريعة مقابل الكاملة مقابل تنبيه الامتحانات فقط
  let mode: RescheduleApprovalMode;
  if (moves.length === 0 && overdueExams.length > 0) {
    mode = 'exams-only';
  } else if (
    moves.length === 1 &&
    !hasNextWeekMoves &&
    !hasUrgentExamConflict &&
    overdueExams.length === 0
  ) {
    mode = 'quick';
  } else {
    mode = 'full';
  }

  const {counts, explanation: expStrings} = AR_STRINGS.reschedule;
  const overdueExamsPhrase = counts.overdueExams(overdueExams.length);

  let explanation: RescheduleExplanation;
  if (mode === 'exams-only') {
    explanation = {
      problem: expStrings.problemExamsOnly(overdueExamsPhrase),
      proposedChange: expStrings.proposedChangeExamsOnly,
      reason: AR_STRINGS.reschedule.overdueExams.description,
      affectedTasks: overdueExams.map((exam) => `«${exam.title}»`).join('، '),
      weeklyImpact: expStrings.weeklyImpactExamsOnly,
    };
  } else {
    const overdueTasksPhrase = counts.overdueTasks(moves.length);
    const problem =
      overdueExams.length > 0
        ? expStrings.problemWithExams(overdueTasksPhrase, overdueExamsPhrase)
        : expStrings.problemMovableOnly(overdueTasksPhrase);

    const daySummaries = dayLoads
      .map((load) =>
        expStrings.proposedChangeDayItem(
          formatDayShortLabel(load.date, today),
          load.movedCount,
        ),
      )
      .join('، ');
    const proposedChange = expStrings.proposedChange(
      counts.tasks(moves.length),
      daySummaries,
    );

    const reason = expStrings.reason({
      dailyTargetMinutes,
      usedDefaultDailyTarget,
      sameSubjectCap: MAX_RESCHEDULED_SAME_SUBJECT_PER_DAY,
      hasUrgentExamConflict,
      avoidedExamDaysCount: avoidedUrgentExamDays.length,
      relaxedSameSubjectCap: anyRelaxedSameSubjectCap,
    });

    const taskTitles = moves.map((move) => `«${move.title}»`).join('، ');
    const affectedTasks =
      overdueExams.length > 0
        ? expStrings.affectedTasksWithExams(
            taskTitles,
            overdueExams.map((exam) => `«${exam.title}»`).join('، '),
          )
        : expStrings.affectedTasksList(taskTitles);

    let weeklyImpact: string;
    if (hasNextWeekMoves) {
      const sortedNextWeekDates = nextWeekMoves
        .map((move) => move.toDate)
        .sort();
      const firstNextWeekLabel = formatDayShortLabel(
        sortedNextWeekDates[0],
        today,
      );
      weeklyImpact = expStrings.weeklyImpactOverflows(
        counts.tasks(nextWeekMoves.length),
        firstNextWeekLabel,
      );
    } else {
      const weekEndLabel = `${getEgyptianDayName(currentWeekRange.end)} ${formatArabicShortDate(currentWeekRange.end)}`;
      weeklyImpact = expStrings.weeklyImpactWithinWeek(weekEndLabel);
    }
    if (hasCapacityOverflow) {
      weeklyImpact += expStrings.weeklyImpactExceedsCapacitySuffix;
    }

    explanation = {
      problem,
      proposedChange,
      reason,
      affectedTasks,
      weeklyImpact,
    };
  }

  return {
    hasProposal: true,
    mode,
    moves,
    overdueExams,
    dayLoads,
    dailyTargetMinutes,
    usedDefaultDailyTarget,
    hasNextWeekMoves,
    hasUrgentExamConflict,
    hasCapacityOverflow,
    avoidedUrgentExamDays,
    explanation,
  };
}
