import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  diffDays,
  getCairoDateTimeParts,
  getWeekRange,
  isValidDateOnly,
  type DateOnlyString,
  type StandardWeekdayIndex,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {
  computeSubjectsProgressMap,
  DEFAULT_LESSON_IMPORTANCE,
  type LessonImportance,
  type LessonRecord,
  type SubjectRecord,
} from '@/src/domain/curriculum';
import {
  BACKLOG_THRESHOLDS,
  BACKLOG_WEIGHTS,
  DEFERRAL_WEIGHTS,
  EXAM_PROXIMITY_THRESHOLDS,
  EXAM_PROXIMITY_WEIGHTS,
  IMPORTANCE_WEIGHTS,
  MAX_PRIORITY_SCORE,
  PREREQUISITE_COMPLETED_STATUSES,
  PREREQUISITE_WEIGHTS,
  SUBJECT_PROGRESS_THRESHOLDS,
  SUBJECT_PROGRESS_WEIGHTS,
  SWAP_PRIORITY_GAP_WARNING_THRESHOLD,
  URGENT_EXAM_DAYS_THRESHOLD,
  WEEKLY_GOAL_WEIGHTS,
} from '@/src/domain/planningConfig';
import {AR_STRINGS} from '@/src/i18n/ar';

/**
 * محرك ترتيب الأولويات وكشف التراكمات (المهمة 8أ).
 * دوال نقية بالكامل دون أي اعتماد على React أو IndexedDB أو سجلات الأداء.
 * (لا تُستخدم سجلات الوقت الفعلي/الأداء في التخطيط قبل المرحلة الثالثة.)
 */

export type PlanningTaskType = 'task' | 'homework' | 'exam';
export type PlanningTaskStatus = 'pending' | 'completed' | 'deferred';

/**
 * نموذج المهمة المقبول من محرك الأولويات.
 * يقبل `dueDate` اختياريًا لدعم حساب المهام غير المؤرخة (تُرتَّب بعد كل المهام المؤرخة
 * بعجلة صفر)، مع التوافق الكامل مع سجل `TaskRecord` الحالي.
 */
export interface PlanningTaskInput {
  id: string;
  title: string;
  type: PlanningTaskType;
  subjectId?: string;
  lessonId?: string;
  dueDate?: DateOnlyString | '';
  dueTime?: TimeOnlyString;
  status: PlanningTaskStatus;
  deferCount?: number;
  estimatedMinutes?: number;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PriorityScoreBreakdown {
  examProximity: number;
  backlog: number;
  deferral: number;
  importance: number;
  prerequisites: number;
  subjectProgress: number;
  weeklyGoal: number;
  total: number;
}

export interface RankedPriorityTask {
  task: PlanningTaskInput;
  score: number;
  maxScore: number;
  breakdown: PriorityScoreBreakdown;
  isUrgentExam: boolean;
  isUndated: boolean;
  daysUntilDue: number | null;
  nearestExamDays: number | null;
  effectiveDeferCount: number;
  subjectOverdueCount: number;
  subjectName: string | null;
  lessonTitle: string | null;
  lessonImportance: LessonImportance;
  blockedByPrerequisiteTitles: string[];
  promotedAsPrerequisiteFor: string | null;
  reason: string;
}

export type BacklogLevel = 'calm' | 'mild' | 'attention';

export interface BacklogSummary {
  level: BacklogLevel;
  label: string;
  detail: string;
  overdueCount: number;
  deferredOftenCount: number;
  overdueBySubject: Record<string, number>;
}

export interface BuildPriorityPlanInput {
  tasks: readonly PlanningTaskInput[];
  subjects: readonly SubjectRecord[];
  lessons: readonly LessonRecord[];
  today: DateOnlyString;
  timeZone?: string;
  weekStartDay?: StandardWeekdayIndex;
  weeklyGoalHours?: number;
  /** اختيار المستخدم المؤقت للجلسة الحالية فقط عند الضغط على «سأبدأ بالمهمة التالية» */
  preferredCurrentTaskId?: string | null;
}

export type SwapPriorityWarningReason = 'urgent_exam' | 'large_score_gap';

export interface SwapPriorityWarning {
  reason: SwapPriorityWarningReason;
  suggestedTaskId: string;
  suggestedTaskTitle: string;
  suggestedTaskType: PlanningTaskType;
  daysUntilDue: number | null;
  scoreDifference: number;
  message: string;
}

export interface PriorityPlanResult {
  rankedTasks: RankedPriorityTask[];
  currentTask: RankedPriorityTask | null;
  nextTask: RankedPriorityTask | null;
  suggestedCurrentTask: RankedPriorityTask | null;
  suggestedNextTask: RankedPriorityTask | null;
  isManuallySwapped: boolean;
  swapWarning: SwapPriorityWarning | null;
  backlog: BacklogSummary;
  weeklyGoalRemaining: boolean;
  completedMinutesThisWeek: number;
}

const COMPLETED_PREREQ_STATUS_SET = new Set<string>(
  PREREQUISITE_COMPLETED_STATUSES,
);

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

export function getEffectiveDeferCount(task: PlanningTaskInput): number {
  if (
    typeof task.deferCount === 'number' &&
    Number.isFinite(task.deferCount) &&
    task.deferCount >= 0
  ) {
    return Math.floor(task.deferCount);
  }
  return task.status === 'deferred' ? 1 : 0;
}

function isLessonUnfinishedForPrerequisite(lesson: LessonRecord): boolean {
  return !COMPLETED_PREREQ_STATUS_SET.has(lesson.status);
}

/**
 * يحسب مجموع الدقائق التقديرية للمهام المكتملة داخل الأسبوع الحالي فقط
 * دون لمس أي سجلات وقت فعلي أو متابعة.
 */
export function computeCompletedEstimatedMinutesThisWeek(
  tasks: readonly PlanningTaskInput[],
  today: DateOnlyString,
  timeZone: string = DEFAULT_TIME_ZONE,
  weekStartDay: StandardWeekdayIndex = DEFAULT_WEEK_START_DAY,
): number {
  const weekRange = getWeekRange(today, weekStartDay);
  let totalMinutes = 0;

  for (const task of tasks) {
    if (task.status !== 'completed') {
      continue;
    }
    const minutes = task.estimatedMinutes ?? 0;
    if (!Number.isFinite(minutes) || minutes <= 0) {
      continue;
    }
    if (!task.completedAt) {
      continue;
    }
    const parsedDate = new Date(task.completedAt);
    if (Number.isNaN(parsedDate.getTime())) {
      continue;
    }
    const localDate = getCairoDateTimeParts(parsedDate, timeZone).date;
    if (localDate >= weekRange.start && localDate <= weekRange.end) {
      totalMinutes += minutes;
    }
  }

  return totalMinutes;
}

/**
 * يكشف التراكمات الحالية من المهام غير المكتملة المتأخرة أو المؤجلة مرتين فأكثر.
 */
export function detectBacklog(
  tasks: readonly PlanningTaskInput[],
  today: DateOnlyString,
): BacklogSummary {
  let overdueCount = 0;
  let deferredOftenCount = 0;
  const overdueBySubject: Record<string, number> = {};

  for (const task of tasks) {
    if (task.status === 'completed') {
      continue;
    }
    const dueDate = getValidDueDate(task);
    if (dueDate !== null && diffDays(today, dueDate) < 0) {
      overdueCount += 1;
      if (task.subjectId) {
        overdueBySubject[task.subjectId] =
          (overdueBySubject[task.subjectId] ?? 0) + 1;
      }
    }
    if (
      getEffectiveDeferCount(task) >= BACKLOG_THRESHOLDS.deferredOftenCount
    ) {
      deferredOftenCount += 1;
    }
  }

  let level: BacklogLevel = 'calm';
  if (
    overdueCount >= BACKLOG_THRESHOLDS.attentionOverdueCount ||
    deferredOftenCount >= BACKLOG_THRESHOLDS.attentionDeferredOftenCount
  ) {
    level = 'attention';
  } else if (overdueCount >= 1 || deferredOftenCount >= 1) {
    level = 'mild';
  }

  return {
    level,
    label: AR_STRINGS.planning.backlogLevels[level],
    detail: AR_STRINGS.planning.backlogSummaryDetail(
      overdueCount,
      deferredOftenCount,
    ),
    overdueCount,
    deferredOftenCount,
    overdueBySubject,
  };
}

function buildTaskReason(item: {
  task: PlanningTaskInput;
  breakdown: PriorityScoreBreakdown;
  isUrgentExam: boolean;
  isUndated: boolean;
  daysUntilDue: number | null;
  nearestExamDays: number | null;
  effectiveDeferCount: number;
  subjectOverdueCount: number;
  subjectName: string | null;
  promotedAsPrerequisiteFor: string | null;
}): string {
  const {reasons} = AR_STRINGS.planning;

  if (item.isUrgentExam && item.daysUntilDue !== null) {
    const name = item.subjectName ?? item.task.title;
    if (item.daysUntilDue < 0) {
      return reasons.urgentExamOverdue(name);
    }
    if (item.daysUntilDue === 0) {
      return reasons.urgentExamToday(name);
    }
    if (item.daysUntilDue === 1) {
      return reasons.urgentExamTomorrow(name);
    }
    if (item.daysUntilDue === 2) {
      return reasons.urgentExamInTwoDays(name);
    }
    return reasons.urgentExamInThreeDays(name);
  }

  if (item.promotedAsPrerequisiteFor) {
    return reasons.prerequisitePromoted(item.promotedAsPrerequisiteFor);
  }

  if (item.isUndated) {
    return reasons.undated;
  }

  const candidates: {weight: number; text: string}[] = [];

  if (item.breakdown.backlog > 0 && item.daysUntilDue !== null) {
    if (
      item.daysUntilDue < 0 &&
      item.subjectOverdueCount >= BACKLOG_THRESHOLDS.subjectHighOverdueCount
    ) {
      candidates.push({
        weight: item.breakdown.backlog,
        text: reasons.overdueWithHighBacklog(item.subjectOverdueCount),
      });
    } else if (item.daysUntilDue < 0) {
      candidates.push({
        weight: item.breakdown.backlog,
        text: reasons.overdueSingle,
      });
    } else if (item.daysUntilDue === 0) {
      candidates.push({
        weight: item.breakdown.backlog,
        text: reasons.dueToday,
      });
    }
  }

  if (item.breakdown.examProximity > 0 && item.nearestExamDays !== null) {
    const name = item.subjectName ?? item.task.title;
    const examText =
      item.nearestExamDays < 0
        ? reasons.urgentExamOverdue(name)
        : item.nearestExamDays === 0
          ? reasons.urgentExamToday(name)
          : reasons.upcomingExamDays(name, item.nearestExamDays);
    candidates.push({
      weight: item.breakdown.examProximity,
      text: examText,
    });
  }

  if (item.breakdown.deferral > 0) {
    const text =
      item.effectiveDeferCount >= 3
        ? reasons.deferredThreeOrMore(item.effectiveDeferCount)
        : item.effectiveDeferCount === 2
          ? reasons.deferredTwice
          : reasons.deferredOnce;
    candidates.push({weight: item.breakdown.deferral, text});
  }

  if (item.breakdown.prerequisites > 0) {
    candidates.push({
      weight: item.breakdown.prerequisites,
      text: reasons.prerequisiteUnlocks,
    });
  }

  if (
    item.breakdown.subjectProgress === SUBJECT_PROGRESS_WEIGHTS.zeroPercent &&
    item.subjectName
  ) {
    candidates.push({
      weight: item.breakdown.subjectProgress,
      text: reasons.subjectNotStarted(item.subjectName),
    });
  }

  if (item.breakdown.importance === IMPORTANCE_WEIGHTS.important) {
    candidates.push({
      weight: item.breakdown.importance,
      text: reasons.importantTask,
    });
  }

  if (item.breakdown.weeklyGoal > 0) {
    candidates.push({
      weight: item.breakdown.weeklyGoal,
      text: reasons.weeklyGoal,
    });
  }

  if (candidates.length === 0) {
    return reasons.defaultHighest;
  }

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i].weight > best.weight) {
      best = candidates[i];
    }
  }
  return best.text;
}

function compareRankedItems(a: RankedPriorityTask, b: RankedPriorityTask): number {
  // 1. القاعدة الثابتة: أي امتحان خلال 3 أيام أو أقل يسبق أي مهمة أخرى
  if (a.isUrgentExam !== b.isUrgentExam) {
    return a.isUrgentExam ? -1 : 1;
  }
  if (a.isUrgentExam && b.isUrgentExam) {
    const aDays = a.daysUntilDue ?? Number.POSITIVE_INFINITY;
    const bDays = b.daysUntilDue ?? Number.POSITIVE_INFINITY;
    if (aDays !== bDays) {
      return aDays - bDays;
    }
  }

  // 2. المهام المؤرخة تسبق دائمًا المهام بدون تاريخ
  if (a.isUndated !== b.isUndated) {
    return a.isUndated ? 1 : -1;
  }

  // 3. الأعلى نقاطًا أولًا
  if (a.score !== b.score) {
    return b.score - a.score;
  }

  // 4. الأسبق في التاريخ (للمؤرخة)
  const aDate = getValidDueDate(a.task) ?? '9999-12-31';
  const bDate = getValidDueDate(b.task) ?? '9999-12-31';
  if (aDate !== bDate) {
    return aDate.localeCompare(bDate);
  }

  // 5. كسر التعادل: الأسبق في الساعة (المهمة بساعة تسبق التي بدون ساعة)
  const aTime = a.task.dueTime ?? '99:99';
  const bTime = b.task.dueTime ?? '99:99';
  if (aTime !== bTime) {
    return aTime.localeCompare(bTime);
  }

  // 6. الأقدم إنشاءً ثم المعرّف لثبات الترتيب
  const createdCompare = a.task.createdAt.localeCompare(b.task.createdAt);
  if (createdCompare !== 0) {
    return createdCompare;
  }
  return a.task.id.localeCompare(b.task.id);
}

/**
 * يتحقق مما إذا كان الدرس `sourceId` يعتمد (مباشرة أو بشكل غير مباشر) على `targetId`
 * عبر دروس سابقة غير منتهية، لمنع الحلقات الدائرية أثناء إعادة الترتيب.
 */
function hasPrerequisitePath(
  sourceId: string,
  targetId: string,
  lessonsById: Map<string, LessonRecord>,
): boolean {
  const visited = new Set<string>();
  const stack = [sourceId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);
    const lesson = lessonsById.get(currentId);
    if (!lesson?.prerequisiteLessonIds) {
      continue;
    }
    for (const prereqId of lesson.prerequisiteLessonIds) {
      if (prereqId === targetId) {
        return true;
      }
      const prereqLesson = lessonsById.get(prereqId);
      if (
        prereqLesson &&
        isLessonUnfinishedForPrerequisite(prereqLesson) &&
        !visited.has(prereqId)
      ) {
        stack.push(prereqId);
      }
    }
  }

  return false;
}

/**
 * يقدّم مهمة الدرس السابق غير المنتهي قبل مهمة الدرس المعتمد عليه داخل نفس الشريحة
 * فقط (لا يقدّم مهمة عادية قبل امتحان عاجل، ولا مهمة غير مؤرخة قبل مؤرخة)،
 * مع حماية كاملة ضد الحلقات الدائرية.
 */
function reorderPartitionByPrerequisites(
  partition: RankedPriorityTask[],
  lessonsById: Map<string, LessonRecord>,
): RankedPriorityTask[] {
  if (partition.length < 2) {
    return partition;
  }

  const ordered = [...partition];
  let remainingMoves = ordered.length * ordered.length;
  let moved = true;

  while (moved && remainingMoves > 0) {
    moved = false;

    for (let i = 0; i < ordered.length; i += 1) {
      const dependentItem = ordered[i];
      const dependentLessonId = dependentItem.task.lessonId;
      if (!dependentLessonId) {
        continue;
      }
      const dependentLesson = lessonsById.get(dependentLessonId);
      const prereqIds = dependentLesson?.prerequisiteLessonIds;
      if (!dependentLesson || !prereqIds || prereqIds.length === 0) {
        continue;
      }

      const unfinishedPrereqSet = new Set(
        prereqIds.filter((prereqId) => {
          if (prereqId === dependentLessonId) {
            return false;
          }
          const prereqLesson = lessonsById.get(prereqId);
          return (
            prereqLesson !== undefined &&
            isLessonUnfinishedForPrerequisite(prereqLesson)
          );
        }),
      );

      if (unfinishedPrereqSet.size === 0) {
        continue;
      }

      let promoteIndex = -1;
      for (let j = i + 1; j < ordered.length; j += 1) {
        const candidateLessonId = ordered[j].task.lessonId;
        if (!candidateLessonId || !unfinishedPrereqSet.has(candidateLessonId)) {
          continue;
        }
        // تجنّب الحلقة الدائرية إذا كان الدرس السابق يعتمد بدوره على الدرس اللاحق
        if (
          hasPrerequisitePath(
            candidateLessonId,
            dependentLessonId,
            lessonsById,
          )
        ) {
          continue;
        }
        promoteIndex = j;
        break;
      }

      if (promoteIndex !== -1) {
        const [promoted] = ordered.splice(promoteIndex, 1);
        const updatedPromoted: RankedPriorityTask = {
          ...promoted,
          promotedAsPrerequisiteFor:
            promoted.promotedAsPrerequisiteFor ?? dependentLesson.title,
        };
        updatedPromoted.reason = buildTaskReason(updatedPromoted);
        ordered.splice(i, 0, updatedPromoted);
        remainingMoves -= 1;
        moved = true;
        break;
      }
    }
  }

  return ordered;
}

/**
 * يبني خطة الأولويات الكاملة: ترتيب المهام غير المكتملة، وتحديد المهمة الحالية والتالية،
 * مع دعم التبديل اليدوي للجلسة الحالية فقط عبر `preferredCurrentTaskId` دون تسجيل أي تقصير.
 */
export function buildPriorityPlan(
  input: BuildPriorityPlanInput,
): PriorityPlanResult {
  const {
    tasks,
    subjects,
    lessons,
    today,
    timeZone = DEFAULT_TIME_ZONE,
    weekStartDay = DEFAULT_WEEK_START_DAY,
    weeklyGoalHours,
    preferredCurrentTaskId = null,
  } = input;

  const backlog = detectBacklog(tasks, today);
  const weekRange = getWeekRange(today, weekStartDay);
  const completedMinutesThisWeek = computeCompletedEstimatedMinutesThisWeek(
    tasks,
    today,
    timeZone,
    weekStartDay,
  );
  const weeklyGoalRemaining =
    weeklyGoalHours === undefined ||
    !Number.isFinite(weeklyGoalHours) ||
    weeklyGoalHours <= 0
      ? true
      : completedMinutesThisWeek < weeklyGoalHours * 60;

  const subjectsById = new Map<string, SubjectRecord>();
  for (const subject of subjects) {
    subjectsById.set(subject.id, subject);
  }

  const lessonsById = new Map<string, LessonRecord>();
  for (const lesson of lessons) {
    lessonsById.set(lesson.id, lesson);
  }

  // خريطة الدروس التي يفتح عليها درس لاحق لم ينتهِ بعد
  const unlockedByLessonId = new Set<string>();
  for (const lesson of lessons) {
    if (
      !lesson.prerequisiteLessonIds ||
      lesson.prerequisiteLessonIds.length === 0
    ) {
      continue;
    }
    if (!isLessonUnfinishedForPrerequisite(lesson)) {
      continue;
    }
    for (const prereqId of lesson.prerequisiteLessonIds) {
      if (prereqId !== lesson.id && lessonsById.has(prereqId)) {
        unlockedByLessonId.add(prereqId);
      }
    }
  }

  const subjectProgressMap = computeSubjectsProgressMap(subjects, lessons);

  // أقرب امتحان مؤرخ غير مكتمل لكل مادة
  const nearestExamDaysBySubject = new Map<string, number>();
  for (const task of tasks) {
    if (task.status === 'completed' || task.type !== 'exam' || !task.subjectId) {
      continue;
    }
    const dueDate = getValidDueDate(task);
    if (dueDate === null) {
      continue;
    }
    const days = diffDays(today, dueDate);
    const currentMin = nearestExamDaysBySubject.get(task.subjectId);
    if (currentMin === undefined || days < currentMin) {
      nearestExamDaysBySubject.set(task.subjectId, days);
    }
  }

  const activeTasks = tasks.filter((task) => task.status !== 'completed');
  const scoredItems: RankedPriorityTask[] = activeTasks.map((task) => {
    const dueDate = getValidDueDate(task);
    const isUndated = dueDate === null;
    const daysUntilDue = dueDate !== null ? diffDays(today, dueDate) : null;
    const isUrgentExam =
      task.type === 'exam' &&
      !isUndated &&
      daysUntilDue !== null &&
      daysUntilDue <= URGENT_EXAM_DAYS_THRESHOLD;

    const subject = task.subjectId ? subjectsById.get(task.subjectId) : undefined;
    const lesson = task.lessonId ? lessonsById.get(task.lessonId) : undefined;
    const lessonImportance: LessonImportance =
      lesson?.importance ?? DEFAULT_LESSON_IMPORTANCE;
    const effectiveDeferCount = getEffectiveDeferCount(task);
    const subjectOverdueCount = task.subjectId
      ? (backlog.overdueBySubject[task.subjectId] ?? 0)
      : 0;

    // 1. قرب الامتحان (0 للغير مؤرخة)
    let examProximity: number = EXAM_PROXIMITY_WEIGHTS.furtherOrNone;
    let nearestExamDays: number | null = null;
    if (!isUndated) {
      if (task.type === 'exam' && daysUntilDue !== null) {
        nearestExamDays = daysUntilDue;
        if (daysUntilDue <= EXAM_PROXIMITY_THRESHOLDS.within3Days) {
          examProximity = EXAM_PROXIMITY_WEIGHTS.within3DaysExam;
        } else if (daysUntilDue <= EXAM_PROXIMITY_THRESHOLDS.within7Days) {
          examProximity = EXAM_PROXIMITY_WEIGHTS.within7Days;
        } else if (daysUntilDue <= EXAM_PROXIMITY_THRESHOLDS.within14Days) {
          examProximity = EXAM_PROXIMITY_WEIGHTS.within14Days;
        }
      } else if (task.subjectId) {
        const subjectExamDays = nearestExamDaysBySubject.get(task.subjectId);
        if (subjectExamDays !== undefined) {
          nearestExamDays = subjectExamDays;
          if (subjectExamDays <= EXAM_PROXIMITY_THRESHOLDS.within3Days) {
            examProximity = EXAM_PROXIMITY_WEIGHTS.within3DaysRelatedTask;
          } else if (subjectExamDays <= EXAM_PROXIMITY_THRESHOLDS.within7Days) {
            examProximity = EXAM_PROXIMITY_WEIGHTS.within7Days;
          } else if (subjectExamDays <= EXAM_PROXIMITY_THRESHOLDS.within14Days) {
            examProximity = EXAM_PROXIMITY_WEIGHTS.within14Days;
          }
        }
      }
    }

    // 2. التراكم والتأخير (0 للغير مؤرخة)
    let backlogScore = 0;
    if (!isUndated && daysUntilDue !== null) {
      if (daysUntilDue < 0) {
        backlogScore += BACKLOG_WEIGHTS.taskOverdue;
      } else if (daysUntilDue === 0) {
        backlogScore += BACKLOG_WEIGHTS.taskDueToday;
      }
      if (subjectOverdueCount >= BACKLOG_THRESHOLDS.subjectHighOverdueCount) {
        backlogScore += BACKLOG_WEIGHTS.subjectHighOverdue;
      } else if (subjectOverdueCount >= 1) {
        backlogScore += BACKLOG_WEIGHTS.subjectModerateOverdue;
      }
    }

    // 3. التأجيل المتكرر
    let deferral = 0;
    if (effectiveDeferCount >= 3) {
      deferral = DEFERRAL_WEIGHTS.threeOrMore;
    } else if (effectiveDeferCount === 2) {
      deferral = DEFERRAL_WEIGHTS.twice;
    } else if (effectiveDeferCount === 1) {
      deferral = DEFERRAL_WEIGHTS.once;
    }

    // 4. أهمية الدرس (الامتحان يحصل تلقائيًا على 12)
    const importance =
      task.type === 'exam'
        ? IMPORTANCE_WEIGHTS.examAutomatic
        : lessonImportance === 'important'
          ? IMPORTANCE_WEIGHTS.important
          : lessonImportance === 'light'
            ? IMPORTANCE_WEIGHTS.light
            : IMPORTANCE_WEIGHTS.normal;

    // 5. الدروس السابقة
    const blockedByPrerequisiteTitles: string[] = [];
    if (lesson?.prerequisiteLessonIds) {
      for (const prereqId of lesson.prerequisiteLessonIds) {
        if (prereqId === lesson.id) {
          continue;
        }
        const prereqLesson = lessonsById.get(prereqId);
        if (prereqLesson && isLessonUnfinishedForPrerequisite(prereqLesson)) {
          blockedByPrerequisiteTitles.push(prereqLesson.title);
        }
      }
    }
    const prerequisites =
      blockedByPrerequisiteTitles.length > 0
        ? PREREQUISITE_WEIGHTS.blockedByUnfinished
        : lesson && unlockedByLessonId.has(lesson.id)
          ? PREREQUISITE_WEIGHTS.unlocksNextLesson
          : 0;

    // 6. تقدم المادة («لا توجد دروس» = null -> 0 نقاط)
    let subjectProgress: number = SUBJECT_PROGRESS_WEIGHTS.noLessons;
    if (task.subjectId) {
      const progress = subjectProgressMap[task.subjectId];
      const percent = progress?.completionPercent ?? null;
      if (percent === null) {
        subjectProgress = SUBJECT_PROGRESS_WEIGHTS.noLessons;
      } else if (percent === 0) {
        subjectProgress = SUBJECT_PROGRESS_WEIGHTS.zeroPercent;
      } else if (percent < SUBJECT_PROGRESS_THRESHOLDS.under30) {
        subjectProgress = SUBJECT_PROGRESS_WEIGHTS.under30Percent;
      } else if (percent < SUBJECT_PROGRESS_THRESHOLDS.seventyOrMore) {
        subjectProgress = SUBJECT_PROGRESS_WEIGHTS.between30And69Percent;
      } else {
        subjectProgress = SUBJECT_PROGRESS_WEIGHTS.seventyOrMorePercent;
      }
    }

    // 7. الهدف الأسبوعي (0 للغير مؤرخة)
    const weeklyGoal =
      !isUndated &&
      dueDate !== null &&
      weeklyGoalRemaining &&
      dueDate <= weekRange.end
        ? WEEKLY_GOAL_WEIGHTS.inCurrentWeekOrOverdueAndGoalRemaining
        : WEEKLY_GOAL_WEIGHTS.otherwise;

    const total =
      examProximity +
      backlogScore +
      deferral +
      importance +
      prerequisites +
      subjectProgress +
      weeklyGoal;

    const breakdown: PriorityScoreBreakdown = {
      examProximity,
      backlog: backlogScore,
      deferral,
      importance,
      prerequisites,
      subjectProgress,
      weeklyGoal,
      total,
    };

    const baseItem: Omit<RankedPriorityTask, 'reason'> = {
      task,
      score: total,
      maxScore: MAX_PRIORITY_SCORE,
      breakdown,
      isUrgentExam,
      isUndated,
      daysUntilDue,
      nearestExamDays,
      effectiveDeferCount,
      subjectOverdueCount,
      subjectName: subject?.name ?? null,
      lessonTitle: lesson?.title ?? null,
      lessonImportance,
      blockedByPrerequisiteTitles,
      promotedAsPrerequisiteFor: null,
    };

    return {
      ...baseItem,
      reason: buildTaskReason(baseItem),
    };
  });

  scoredItems.sort(compareRankedItems);

  const urgentExams = scoredItems.filter((item) => item.isUrgentExam);
  const datedRegular = scoredItems.filter(
    (item) => !item.isUrgentExam && !item.isUndated,
  );
  const undated = scoredItems.filter((item) => item.isUndated);

  const rankedTasks = [
    ...urgentExams,
    ...reorderPartitionByPrerequisites(datedRegular, lessonsById),
    ...reorderPartitionByPrerequisites(undated, lessonsById),
  ];

  const suggestedCurrentTask = rankedTasks[0] ?? null;
  const suggestedNextTask = rankedTasks[1] ?? null;

  let currentTask = suggestedCurrentTask;
  let nextTask = suggestedNextTask;
  let isManuallySwapped = false;

  if (
    preferredCurrentTaskId &&
    rankedTasks.length >= 2 &&
    suggestedCurrentTask &&
    preferredCurrentTaskId !== suggestedCurrentTask.task.id
  ) {
    const preferredIndex = rankedTasks.findIndex(
      (item) => item.task.id === preferredCurrentTaskId,
    );
    if (preferredIndex !== -1) {
      currentTask = rankedTasks[preferredIndex];
      nextTask = suggestedCurrentTask;
      isManuallySwapped = true;
    }
  }

  const swapWarning =
    isManuallySwapped && suggestedCurrentTask && currentTask
      ? evaluateManualSwapWarning(suggestedCurrentTask, currentTask)
      : null;

  return {
    rankedTasks,
    currentTask,
    nextTask,
    suggestedCurrentTask,
    suggestedNextTask,
    isManuallySwapped,
    swapWarning,
    backlog,
    weeklyGoalRemaining,
    completedMinutesThisWeek,
  };
}

/**
 * يقيّم ما إذا كان تبديل الطالب إلى مهمة أخرى للجلسة يستدعي تنبيهًا لطيفًا
 * (دون منع المتابعة ودون لغة لوم) عند وجود امتحان عاجل أو فرق نقاط واضح.
 */
export function evaluateManualSwapWarning(
  suggestedCurrent: RankedPriorityTask,
  chosenCurrent: RankedPriorityTask,
): SwapPriorityWarning | null {
  if (suggestedCurrent.task.id === chosenCurrent.task.id) {
    return null;
  }

  const scoreDifference = suggestedCurrent.score - chosenCurrent.score;
  const isUrgentExamGap =
    suggestedCurrent.isUrgentExam && !chosenCurrent.isUrgentExam;
  const isLargeScoreGap =
    scoreDifference >= SWAP_PRIORITY_GAP_WARNING_THRESHOLD;

  if (!isUrgentExamGap && !isLargeScoreGap) {
    return null;
  }

  const reason: SwapPriorityWarningReason = isUrgentExamGap
    ? 'urgent_exam'
    : 'large_score_gap';
  const {swapWarnings} = AR_STRINGS.planning;
  const timingPhrase =
    suggestedCurrent.daysUntilDue !== null
      ? swapWarnings.timingPhrase(suggestedCurrent.daysUntilDue)
      : null;

  const message =
    suggestedCurrent.task.type === 'exam' && timingPhrase !== null
      ? swapWarnings.exam(suggestedCurrent.task.title, timingPhrase)
      : timingPhrase !== null
        ? swapWarnings.taskWithDate(
            suggestedCurrent.task.title,
            timingPhrase,
            scoreDifference,
          )
        : swapWarnings.taskWithoutDate(
            suggestedCurrent.task.title,
            scoreDifference,
          );

  return {
    reason,
    suggestedTaskId: suggestedCurrent.task.id,
    suggestedTaskTitle: suggestedCurrent.task.title,
    suggestedTaskType: suggestedCurrent.task.type,
    daysUntilDue: suggestedCurrent.daysUntilDue,
    scoreDifference,
    message,
  };
}
