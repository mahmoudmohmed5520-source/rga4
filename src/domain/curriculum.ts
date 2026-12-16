import {
  isValidDateOnly,
  isValidTimeOnly,
  type DateOnlyString,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {AR_STRINGS} from '@/src/i18n/ar';

export const LESSON_STATUSES = [
  AR_STRINGS.curriculum.lessonStatuses.notStarted,
  AR_STRINGS.curriculum.lessonStatuses.inProgress,
  AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
  AR_STRINGS.curriculum.lessonStatuses.studiedAndUnderstood,
  AR_STRINGS.curriculum.lessonStatuses.exercisesSolved,
  AR_STRINGS.curriculum.lessonStatuses.needsReview,
  AR_STRINGS.curriculum.lessonStatuses.mastered,
] as const;

export type LessonStatus = (typeof LESSON_STATUSES)[number];

export const DEFAULT_LESSON_STATUS: LessonStatus =
  AR_STRINGS.curriculum.lessonStatuses.notStarted;

export const LESSON_IMPORTANCES = ['normal', 'important', 'light'] as const;
export type LessonImportance = (typeof LESSON_IMPORTANCES)[number];
export const DEFAULT_LESSON_IMPORTANCE: LessonImportance = 'normal';

export function isValidLessonImportance(
  value: string,
): value is LessonImportance {
  return (LESSON_IMPORTANCES as readonly string[]).includes(value);
}

export type SubjectDifficulty = 'easy' | 'medium' | 'hard';

export interface StudentProfileRecord {
  id: 'default';
  stage: string;
  grade: string;
  educationSystem: string;
  dailyTargetMinutes: number;
  weeklyGoalHours: number;
  updatedAt: string;
}

export interface SubjectRecord {
  id: string;
  name: string;
  difficulty?: SubjectDifficulty;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnitRecord {
  id: string;
  subjectId: string;
  title: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface LessonRecord {
  id: string;
  subjectId: string;
  unitId?: string;
  title: string;
  status: LessonStatus;
  importance?: LessonImportance;
  prerequisiteLessonIds?: string[];
  targetDate?: DateOnlyString;
  targetTime?: TimeOnlyString;
  estimatedMinutes?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ValidationResult<T> =
  | {ok: true; value: T}
  | {ok: false; errors: string[]};

export interface StudentProfileInput {
  stage: string;
  grade: string;
  educationSystem: string;
  dailyTargetMinutes: number;
  weeklyGoalHours: number;
}

export function validateStudentProfileInput(
  input: StudentProfileInput,
): ValidationResult<StudentProfileInput> {
  const errors: string[] = [];
  const stage = input.stage.trim();
  const grade = input.grade.trim();
  const educationSystem = input.educationSystem.trim();

  if (!stage) {
    errors.push(AR_STRINGS.curriculum.validation.stageRequired);
  }
  if (!grade) {
    errors.push(AR_STRINGS.curriculum.validation.gradeRequired);
  }
  if (!educationSystem) {
    errors.push(AR_STRINGS.curriculum.validation.educationSystemRequired);
  }
  if (
    !Number.isInteger(input.dailyTargetMinutes) ||
    input.dailyTargetMinutes < 15 ||
    input.dailyTargetMinutes > 960
  ) {
    errors.push(AR_STRINGS.curriculum.validation.invalidDailyTarget);
  }
  if (
    !Number.isFinite(input.weeklyGoalHours) ||
    input.weeklyGoalHours < 1 ||
    input.weeklyGoalHours > 100
  ) {
    errors.push(AR_STRINGS.curriculum.validation.invalidWeeklyTarget);
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      stage,
      grade,
      educationSystem,
      dailyTargetMinutes: input.dailyTargetMinutes,
      weeklyGoalHours: Math.round(input.weeklyGoalHours * 10) / 10,
    },
  };
}

export interface SubjectInput {
  name: string;
  difficulty?: SubjectDifficulty;
  notes?: string;
}

export function validateSubjectInput(
  input: SubjectInput,
  existingSubjects: readonly SubjectRecord[],
  editingSubjectId?: string,
): ValidationResult<SubjectInput> {
  const errors: string[] = [];
  const name = input.name.trim();
  const notes = input.notes?.trim() || undefined;

  if (!name) {
    errors.push(AR_STRINGS.curriculum.validation.subjectNameRequired);
  } else {
    const normalized = name.toLocaleLowerCase('ar');
    const isDuplicate = existingSubjects.some(
      (subject) =>
        subject.id !== editingSubjectId &&
        subject.name.trim().toLocaleLowerCase('ar') === normalized,
    );
    if (isDuplicate) {
      errors.push(AR_STRINGS.curriculum.validation.duplicateSubjectName);
    }
  }

  if (
    input.difficulty !== undefined &&
    input.difficulty !== 'easy' &&
    input.difficulty !== 'medium' &&
    input.difficulty !== 'hard'
  ) {
    errors.push(AR_STRINGS.curriculum.validation.invalidDifficulty);
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      name,
      difficulty: input.difficulty,
      notes,
    },
  };
}

export interface UnitInput {
  subjectId: string;
  title: string;
  order?: number;
}

export interface NormalizedUnitInput {
  subjectId: string;
  title: string;
  order: number;
}

export function getNextUnitOrder(
  units: readonly UnitRecord[],
  subjectId: string,
): number {
  let maxOrder = 0;
  for (const unit of units) {
    if (unit.subjectId === subjectId && unit.order > maxOrder) {
      maxOrder = unit.order;
    }
  }
  return maxOrder + 1;
}

export function validateUnitInput(
  input: UnitInput,
  existingSubjects: readonly SubjectRecord[],
  existingUnits: readonly UnitRecord[],
): ValidationResult<NormalizedUnitInput> {
  const errors: string[] = [];
  const title = input.title.trim();
  const subjectExists = existingSubjects.some(
    (subject) => subject.id === input.subjectId,
  );

  if (!subjectExists) {
    errors.push(AR_STRINGS.curriculum.validation.subjectNotFound);
  }
  if (!title) {
    errors.push(AR_STRINGS.curriculum.validation.unitTitleRequired);
  }

  const resolvedOrder =
    input.order === undefined
      ? getNextUnitOrder(existingUnits, input.subjectId)
      : input.order;

  if (!Number.isInteger(resolvedOrder) || resolvedOrder < 1) {
    errors.push(AR_STRINGS.curriculum.validation.invalidUnitOrder);
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  return {
    ok: true,
    value: {
      subjectId: input.subjectId,
      title,
      order: resolvedOrder,
    },
  };
}

export interface LessonInput {
  subjectId: string;
  unitId?: string;
  title: string;
  status?: LessonStatus;
  importance?: LessonImportance;
  prerequisiteLessonIds?: string[];
  targetDate?: string;
  targetTime?: string;
  estimatedMinutes?: number;
  notes?: string;
}

export interface NormalizedLessonInput {
  subjectId: string;
  unitId?: string;
  title: string;
  status: LessonStatus;
  importance: LessonImportance;
  prerequisiteLessonIds?: string[];
  targetDate?: DateOnlyString;
  targetTime?: TimeOnlyString;
  estimatedMinutes?: number;
  notes?: string;
}

export function isValidLessonStatus(status: string): status is LessonStatus {
  return (LESSON_STATUSES as readonly string[]).includes(status);
}

export function validateLessonInput(
  input: LessonInput,
  existingSubjects: readonly SubjectRecord[],
  existingUnits: readonly UnitRecord[],
): ValidationResult<NormalizedLessonInput> {
  const errors: string[] = [];
  const title = input.title.trim();
  const unitId = input.unitId?.trim() || undefined;
  const targetDateRaw = input.targetDate?.trim() || undefined;
  const targetTimeRaw = input.targetTime?.trim() || undefined;
  const notes = input.notes?.trim() || undefined;
  const status = input.status ?? DEFAULT_LESSON_STATUS;
  const importance = input.importance ?? DEFAULT_LESSON_IMPORTANCE;

  const subjectExists = existingSubjects.some(
    (subject) => subject.id === input.subjectId,
  );
  if (!subjectExists) {
    errors.push(AR_STRINGS.curriculum.validation.subjectNotFound);
  }

  if (unitId !== undefined) {
    const unit = existingUnits.find((candidate) => candidate.id === unitId);
    if (!unit) {
      errors.push(AR_STRINGS.curriculum.validation.unitNotFound);
    } else if (unit.subjectId !== input.subjectId) {
      errors.push(AR_STRINGS.curriculum.validation.unitSubjectMismatch);
    }
  }

  if (!title) {
    errors.push(AR_STRINGS.curriculum.validation.lessonTitleRequired);
  }

  if (!isValidLessonStatus(status)) {
    errors.push(AR_STRINGS.curriculum.validation.invalidLessonStatus);
  }

  if (!isValidLessonImportance(importance)) {
    errors.push(AR_STRINGS.curriculum.validation.invalidLessonImportance);
  }

  let validatedDate: DateOnlyString | undefined;
  if (targetDateRaw !== undefined) {
    if (!isValidDateOnly(targetDateRaw)) {
      errors.push(AR_STRINGS.curriculum.validation.invalidTargetDate);
    } else {
      validatedDate = targetDateRaw;
    }
  }

  let validatedTime: TimeOnlyString | undefined;
  if (targetTimeRaw !== undefined) {
    if (!targetDateRaw) {
      errors.push(AR_STRINGS.curriculum.validation.timeWithoutDate);
    } else if (!isValidTimeOnly(targetTimeRaw)) {
      errors.push(AR_STRINGS.curriculum.validation.invalidTargetTime);
    } else {
      validatedTime = targetTimeRaw;
    }
  }

  if (
    input.estimatedMinutes !== undefined &&
    (!Number.isInteger(input.estimatedMinutes) ||
      input.estimatedMinutes < 1 ||
      input.estimatedMinutes > 600)
  ) {
    errors.push(AR_STRINGS.curriculum.validation.invalidEstimatedMinutes);
  }

  if (errors.length > 0) {
    return {ok: false, errors};
  }

  const normalizedPrerequisites = input.prerequisiteLessonIds
    ? Array.from(
        new Set(
          input.prerequisiteLessonIds
            .map((id) => id.trim())
            .filter((id) => id.length > 0),
        ),
      )
    : undefined;

  return {
    ok: true,
    value: {
      subjectId: input.subjectId,
      unitId,
      title,
      status,
      importance,
      prerequisiteLessonIds:
        normalizedPrerequisites && normalizedPrerequisites.length > 0
          ? normalizedPrerequisites
          : undefined,
      targetDate: validatedDate,
      targetTime: validatedTime,
      estimatedMinutes: input.estimatedMinutes,
      notes,
    },
  };
}

export interface SubjectCascadePlan {
  subjectId: string;
  unitIdsToDelete: string[];
  lessonIdsToDelete: string[];
}

export function planSubjectCascadeDeletion(
  subjectId: string,
  units: readonly UnitRecord[],
  lessons: readonly LessonRecord[],
): SubjectCascadePlan {
  const unitIdsToDelete = units
    .filter((unit) => unit.subjectId === subjectId)
    .map((unit) => unit.id);
  const unitIdSet = new Set(unitIdsToDelete);

  const lessonIdsToDelete = lessons
    .filter(
      (lesson) =>
        lesson.subjectId === subjectId ||
        (lesson.unitId !== undefined && unitIdSet.has(lesson.unitId)),
    )
    .map((lesson) => lesson.id);

  return {
    subjectId,
    unitIdsToDelete,
    lessonIdsToDelete,
  };
}

export interface UnitCascadePlan {
  unitId: string;
  lessonIdsToDelete: string[];
}

export function planUnitCascadeDeletion(
  unitId: string,
  lessons: readonly LessonRecord[],
): UnitCascadePlan {
  return {
    unitId,
    lessonIdsToDelete: lessons
      .filter((lesson) => lesson.unitId === unitId)
      .map((lesson) => lesson.id),
  };
}

export interface SubjectProgressSummary {
  totalLessons: number;
  masteredLessons: number;
  hasLessons: boolean;
  completionPercent: number | null;
  displayLabel: string;
}

export function getLessonStatusWeight(status: LessonStatus): number {
  const index = LESSON_STATUSES.indexOf(status);
  if (index <= 0) {
    return 0;
  }
  const maxIndex = LESSON_STATUSES.length - 1;
  return (index / maxIndex) * 100;
}

export function computeSubjectProgress(
  lessons: readonly LessonRecord[],
): SubjectProgressSummary {
  const totalLessons = lessons.length;
  const masteredStatus = AR_STRINGS.curriculum.lessonStatuses.mastered;
  const masteredLessons = lessons.filter(
    (lesson) => lesson.status === masteredStatus,
  ).length;

  if (totalLessons === 0) {
    return {
      totalLessons: 0,
      masteredLessons: 0,
      hasLessons: false,
      completionPercent: null,
      displayLabel: AR_STRINGS.curriculum.noLessonsProgressLabel,
    };
  }

  let totalWeight = 0;
  for (const lesson of lessons) {
    totalWeight += getLessonStatusWeight(lesson.status);
  }

  const completionPercent = Math.round(totalWeight / totalLessons);

  return {
    totalLessons,
    masteredLessons,
    hasLessons: true,
    completionPercent,
    displayLabel: AR_STRINGS.curriculum.subjectProgressPercent(completionPercent),
  };
}

export function computeSubjectsProgressMap(
  subjects: readonly SubjectRecord[],
  lessons: readonly LessonRecord[],
): Record<string, SubjectProgressSummary> {
  const lessonsBySubject = new Map<string, LessonRecord[]>();
  for (const lesson of lessons) {
    const bucket = lessonsBySubject.get(lesson.subjectId);
    if (bucket) {
      bucket.push(lesson);
    } else {
      lessonsBySubject.set(lesson.subjectId, [lesson]);
    }
  }

  const progressMap: Record<string, SubjectProgressSummary> = {};
  for (const subject of subjects) {
    progressMap[subject.id] = computeSubjectProgress(
      lessonsBySubject.get(subject.id) ?? [],
    );
  }
  return progressMap;
}
