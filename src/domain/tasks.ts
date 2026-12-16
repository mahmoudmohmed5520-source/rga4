import {
  cairoDateTimeToUtcDate,
  DEFAULT_TIME_ZONE,
  isValidDateOnly,
  isValidTimeOnly,
  type DateOnlyString,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {
  isValidLessonStatus,
  LESSON_STATUSES,
  type LessonRecord,
  type LessonStatus,
  type SubjectRecord,
  type ValidationResult,
} from '@/src/domain/curriculum';
import type {TaskRecord} from '@/src/db/database';
import {AR_STRINGS} from '@/src/i18n/ar';

export const TASK_TYPES = ['task', 'homework', 'exam'] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = ['pending', 'completed', 'deferred'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type TaskDueDateState =
  | 'completed'
  | 'overdue'
  | 'today'
  | 'upcoming'
  | 'undated';

export interface TaskInput {
  title: string;
  type: TaskType;
  subjectId?: string;
  lessonId?: string;
  dueDate?: string;
  dueTime?: string;
  estimatedMinutes?: number;
  notes?: string;
}

export interface NormalizedTaskInput {
  title: string;
  type: TaskType;
  subjectId?: string;
  lessonId?: string;
  dueDate?: DateOnlyString;
  dueTime?: TimeOnlyString;
  estimatedMinutes?: number;
  notes?: string;
}

export interface PostCompletionInput {
  actualMinutes: number;
  lessonStatusAfter?: LessonStatus;
  understood?: boolean;
  neededReexplanation?: boolean;
  wroteNotes?: boolean;
  solvedExercises?: boolean;
  unclearPoint?: string;
  needsReview?: boolean;
}

export interface NormalizedPostCompletionInput {
  actualMinutes: number;
  lessonStatusAfter?: LessonStatus;
  understood?: boolean;
  neededReexplanation?: boolean;
  wroteNotes?: boolean;
  solvedExercises?: boolean;
  unclearPoint?: string;
  needsReview?: boolean;
}

export interface TaskFilterState {
  type: 'all' | TaskType;
  status: 'all' | TaskStatus;
  subjectId: 'all' | string;
}

export const DEFAULT_TASK_FILTERS: TaskFilterState = {
  type: 'all',
  status: 'all',
  subjectId: 'all',
};

export interface TasksSummary {
  total: number;
  pending: number;
  completed: number;
  deferred: number;
  examsCount: number;
}

export function isValidTaskType(value: string): value is TaskType {
  return (TASK_TYPES as readonly string[]).includes(value);
}

export function isValidTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

export function getLessonStatusIndex(status: LessonStatus): number {
  return LESSON_STATUSES.indexOf(status);
}

export function validateTaskInput(
  input: TaskInput,
  existingSubjects: readonly SubjectRecord[],
  existingLessons: readonly LessonRecord[],
  timeZone: string = DEFAULT_TIME_ZONE,
): ValidationResult<NormalizedTaskInput> {
  const errors: string[] = [];
  const title = input.title.trim();
  const rawSubjectId = input.subjectId?.trim() || undefined;
  const rawLessonId = input.lessonId?.trim() || undefined;
  const rawDueDate = input.dueDate?.trim() ?? '';
  const isExam = input.type === 'exam';
  const rawDueTime = input.dueTime?.trim() || undefined;
  const notes = input.notes?.trim() || undefined;

  if (!title) {
    errors.push(AR_STRINGS.tasks.validation.titleRequired);
  }

  if (!isValidTaskType(input.type)) {
    errors.push(AR_STRINGS.tasks.validation.invalidType);
  }

  let resolvedSubjectId: string | undefined;
  if (rawSubjectId !== undefined) {
    const subjectExists = existingSubjects.some(
      (subject) => subject.id === rawSubjectId,
    );
    if (!subjectExists) {
      errors.push(AR_STRINGS.tasks.validation.subjectNotFound);
    } else {
      resolvedSubjectId = rawSubjectId;
    }
  }

  let resolvedLessonId: string | undefined;
  if (rawLessonId !== undefined) {
    const lesson = existingLessons.find(
      (candidate) => candidate.id === rawLessonId,
    );
    if (!lesson) {
      errors.push(AR_STRINGS.tasks.validation.lessonNotFound);
    } else if (
      resolvedSubjectId !== undefined &&
      lesson.subjectId !== resolvedSubjectId
    ) {
      errors.push(AR_STRINGS.tasks.validation.lessonSubjectMismatch);
    } else {
      resolvedLessonId = lesson.id;
      if (resolvedSubjectId === undefined) {
        resolvedSubjectId = lesson.subjectId;
      }
    }
  }

  let validatedDate: DateOnlyString | undefined;
  if (!rawDueDate) {
    if (isExam) {
      errors.push(AR_STRINGS.tasks.validation.dueDateRequired);
    }
  } else if (!isValidDateOnly(rawDueDate)) {
    errors.push(AR_STRINGS.tasks.validation.invalidDueDate);
  } else {
    validatedDate = rawDueDate;
  }

  let validatedTime: TimeOnlyString | undefined;
  if (rawDueTime !== undefined) {
    if (!rawDueDate || validatedDate === undefined) {
      errors.push(AR_STRINGS.tasks.validation.timeWithoutDate);
    } else if (!isValidTimeOnly(rawDueTime)) {
      errors.push(AR_STRINGS.tasks.validation.invalidDueTime);
    } else {
      const dstCheck = cairoDateTimeToUtcDate(
        validatedDate,
        rawDueTime,
        timeZone,
      );
      if (!dstCheck.ok && dstCheck.reason === 'non_existent_time') {
        errors.push(AR_STRINGS.tasks.validation.nonExistentDstTime);
      } else {
        validatedTime = rawDueTime;
      }
    }
  }

  if (
    input.estimatedMinutes !== undefined &&
    (!Number.isInteger(input.estimatedMinutes) ||
      input.estimatedMinutes < 1 ||
      input.estimatedMinutes > 600)
  ) {
    errors.push(AR_STRINGS.tasks.validation.invalidEstimatedMinutes);
  }

  if (errors.length > 0 || (isExam && validatedDate === undefined)) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      title,
      type: input.type,
      subjectId: resolvedSubjectId,
      lessonId: resolvedLessonId,
      dueDate: validatedDate,
      dueTime: validatedTime,
      estimatedMinutes: input.estimatedMinutes,
      notes,
    },
  };
}

/**
 * يتحقق من مدخلات نموذج ما بعد إتمام المهمة (الوقت الفعلي + حالة الدرس المختارة + أسئلة المتابعة).
 * لا يغيّر حالة الدرس تلقائيًا إلى «مكتمل ومتقن»؛ يجب أن يختارها الطالب صراحةً عند وجود درس مرتبط.
 */
export function validatePostCompletionInput(
  input: PostCompletionInput,
  hasLinkedLesson: boolean,
): ValidationResult<NormalizedPostCompletionInput> {
  const errors: string[] = [];

  if (
    typeof input.actualMinutes !== 'number' ||
    !Number.isInteger(input.actualMinutes) ||
    input.actualMinutes < 1 ||
    input.actualMinutes > 1440
  ) {
    errors.push(AR_STRINGS.tasks.validation.actualMinutesInvalid);
  }

  let validatedLessonStatus: LessonStatus | undefined;
  if (hasLinkedLesson) {
    if (!input.lessonStatusAfter) {
      errors.push(AR_STRINGS.tasks.validation.lessonStatusRequired);
    } else if (!isValidLessonStatus(input.lessonStatusAfter)) {
      errors.push(AR_STRINGS.tasks.validation.invalidLessonStatus);
    } else {
      validatedLessonStatus = input.lessonStatusAfter;
    }
  } else if (input.lessonStatusAfter !== undefined) {
    if (!isValidLessonStatus(input.lessonStatusAfter)) {
      errors.push(AR_STRINGS.tasks.validation.invalidLessonStatus);
    } else {
      validatedLessonStatus = input.lessonStatusAfter;
    }
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  const unclearPoint = input.unclearPoint?.trim() || undefined;

  return {
    ok: true,
    value: {
      actualMinutes: input.actualMinutes,
      lessonStatusAfter: validatedLessonStatus,
      understood:
        typeof input.understood === 'boolean' ? input.understood : undefined,
      neededReexplanation:
        typeof input.neededReexplanation === 'boolean'
          ? input.neededReexplanation
          : undefined,
      wroteNotes:
        typeof input.wroteNotes === 'boolean' ? input.wroteNotes : undefined,
      solvedExercises:
        typeof input.solvedExercises === 'boolean'
          ? input.solvedExercises
          : undefined,
      unclearPoint,
      needsReview:
        typeof input.needsReview === 'boolean' ? input.needsReview : undefined,
    },
  };
}

/**
 * ترتيب زمني بسيط للعرض فقط (لا يُعد محرك أولويات أو تخطيطًا؛ محرك التخطيط يُبنى في المهمة 8).
 */
export function sortTasksForDisplay(tasks: readonly TaskRecord[]): TaskRecord[] {
  return [...tasks].sort((a, b) => {
    const aHasDate = Boolean(a.dueDate && a.dueDate.trim().length > 0);
    const bHasDate = Boolean(b.dueDate && b.dueDate.trim().length > 0);
    if (aHasDate !== bHasDate) {
      return aHasDate ? -1 : 1;
    }

    if (aHasDate && bHasDate && a.dueDate && b.dueDate) {
      const dateDiff = a.dueDate.localeCompare(b.dueDate);
      if (dateDiff !== 0) return dateDiff;

      const timeA = a.dueTime ?? '99:99';
      const timeB = b.dueTime ?? '99:99';
      const timeDiff = timeA.localeCompare(timeB);
      if (timeDiff !== 0) return timeDiff;
    }

    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function filterTasks(
  tasks: readonly TaskRecord[],
  filters: TaskFilterState,
): TaskRecord[] {
  return tasks.filter((task) => {
    if (filters.type !== 'all' && task.type !== filters.type) {
      return false;
    }
    if (filters.status !== 'all' && task.status !== filters.status) {
      return false;
    }
    if (filters.subjectId !== 'all' && task.subjectId !== filters.subjectId) {
      return false;
    }
    return true;
  });
}

export function hasActiveTaskFilters(filters: TaskFilterState): boolean {
  return (
    filters.type !== 'all' ||
    filters.status !== 'all' ||
    filters.subjectId !== 'all'
  );
}

/**
 * يضمن ظهور المهمة فورًا بعد إضافتها أو تعديلها أو تغيير حالتها بإلغاء أبعاد التصفية المتعارضة معها فقط.
 */
export function resolveFiltersToRevealTask(
  current: TaskFilterState,
  task: Pick<TaskRecord, 'type' | 'status' | 'subjectId'>,
): {filters: TaskFilterState; filtersAdjusted: boolean} {
  let filtersAdjusted = false;
  const next: TaskFilterState = {...current};

  if (next.type !== 'all' && next.type !== task.type) {
    next.type = 'all';
    filtersAdjusted = true;
  }
  if (next.status !== 'all' && next.status !== task.status) {
    next.status = 'all';
    filtersAdjusted = true;
  }
  if (next.subjectId !== 'all' && next.subjectId !== task.subjectId) {
    next.subjectId = 'all';
    filtersAdjusted = true;
  }

  return {filters: next, filtersAdjusted};
}

export function computeTasksSummary(tasks: readonly TaskRecord[]): TasksSummary {
  let pending = 0;
  let completed = 0;
  let deferred = 0;
  let examsCount = 0;

  for (const task of tasks) {
    if (task.status === 'pending') pending += 1;
    else if (task.status === 'completed') completed += 1;
    else if (task.status === 'deferred') deferred += 1;

    if (task.type === 'exam') examsCount += 1;
  }

  return {
    total: tasks.length,
    pending,
    completed,
    deferred,
    examsCount,
  };
}

export function getTaskDueDateState(
  task: Pick<TaskRecord, 'dueDate' | 'status'>,
  todayDate: DateOnlyString,
): TaskDueDateState {
  if (task.status === 'completed') {
    return 'completed';
  }
  if (!task.dueDate || task.dueDate.trim() === '') {
    return 'undated';
  }
  if (task.dueDate < todayDate) {
    return 'overdue';
  }
  if (task.dueDate === todayDate) {
    return 'today';
  }
  return 'upcoming';
}
