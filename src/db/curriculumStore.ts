import {db, type Rga3Database} from '@/src/db/database';
import {
  isValidLessonStatus,
  planSubjectCascadeDeletion,
  planUnitCascadeDeletion,
  validateLessonInput,
  validateStudentProfileInput,
  validateSubjectInput,
  validateUnitInput,
  type LessonInput,
  type LessonRecord,
  type LessonStatus,
  type StudentProfileInput,
  type StudentProfileRecord,
  type SubjectCascadePlan,
  type SubjectInput,
  type SubjectRecord,
  type UnitCascadePlan,
  type UnitInput,
  type UnitRecord,
} from '@/src/domain/curriculum';
import {AR_STRINGS} from '@/src/i18n/ar';

function createEntityId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export type StoreActionResult<T> =
  | {ok: true; data: T}
  | {ok: false; errors: string[]};

export interface CurriculumSnapshot {
  profile: StudentProfileRecord | null;
  subjects: SubjectRecord[];
  units: UnitRecord[];
  lessons: LessonRecord[];
}

export async function loadCurriculumSnapshot(
  database: Rga3Database = db,
): Promise<CurriculumSnapshot> {
  await database.open();
  const [profile, subjects, units, lessons] = await Promise.all([
    database.studentProfile.get('default'),
    database.subjects.orderBy('createdAt').toArray(),
    database.units.orderBy('order').toArray(),
    database.lessons.toArray(),
  ]);

  return {
    profile: profile ?? null,
    subjects,
    units,
    lessons,
  };
}

export async function saveStudentProfile(
  input: StudentProfileInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<StudentProfileRecord>> {
  const validation = validateStudentProfileInput(input);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  await database.open();
  const record: StudentProfileRecord = {
    id: 'default',
    ...validation.value,
    updatedAt: now.toISOString(),
  };
  await database.studentProfile.put(record);
  return {ok: true, data: record};
}

export async function createSubject(
  input: SubjectInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<SubjectRecord>> {
  await database.open();
  const existingSubjects = await database.subjects.toArray();
  const validation = validateSubjectInput(input, existingSubjects);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();
  const record: SubjectRecord = {
    id: createEntityId('sub'),
    ...validation.value,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await database.subjects.add(record);
  return {ok: true, data: record};
}

export async function updateSubject(
  subjectId: string,
  input: SubjectInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<SubjectRecord>> {
  await database.open();
  const existingSubjects = await database.subjects.toArray();
  const current = existingSubjects.find((s) => s.id === subjectId);
  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.subjectNotFound],
    };
  }

  const validation = validateSubjectInput(input, existingSubjects, subjectId);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const updated: SubjectRecord = {
    ...current,
    name: validation.value.name,
    difficulty: validation.value.difficulty,
    notes: validation.value.notes,
    updatedAt: now.toISOString(),
  };
  await database.subjects.put(updated);
  return {ok: true, data: updated};
}

export async function deleteSubjectCascade(
  subjectId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<SubjectCascadePlan>> {
  await database.open();
  return database.transaction(
    'rw',
    [
      database.subjects,
      database.units,
      database.lessons,
      database.recurringClasses,
      database.classExceptions,
    ],
    async () => {
      const subject = await database.subjects.get(subjectId);
      if (!subject) {
        return {
          ok: false,
          errors: [AR_STRINGS.curriculum.validation.subjectNotFound],
        };
      }

      const [units, lessons, recurringClasses] = await Promise.all([
        database.units.where('subjectId').equals(subjectId).toArray(),
        database.lessons.where('subjectId').equals(subjectId).toArray(),
        database.recurringClasses.where('subjectId').equals(subjectId).toArray(),
      ]);

      const plan = planSubjectCascadeDeletion(subjectId, units, lessons);
      const recurringIds = recurringClasses.map((item) => item.id);

      if (recurringIds.length > 0) {
        await database.classExceptions
          .where('recurringClassId')
          .anyOf(recurringIds)
          .delete();
        await database.recurringClasses.bulkDelete(recurringIds);
      }

      // حذف الدروس الاستثنائية المرتبطة مباشرة بالمادة
      const allExceptions = await database.classExceptions.toArray();
      const addedSubjectExceptionIds = allExceptions
        .filter((ex) => ex.subjectId === subjectId)
        .map((ex) => ex.id);
      if (addedSubjectExceptionIds.length > 0) {
        await database.classExceptions.bulkDelete(addedSubjectExceptionIds);
      }

      if (plan.lessonIdsToDelete.length > 0) {
        await database.lessons.bulkDelete(plan.lessonIdsToDelete);
      }
      if (plan.unitIdsToDelete.length > 0) {
        await database.units.bulkDelete(plan.unitIdsToDelete);
      }
      await database.subjects.delete(subjectId);

      return {ok: true, data: plan};
    },
  );
}

export async function createUnit(
  input: UnitInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<UnitRecord>> {
  await database.open();
  const [subjects, units] = await Promise.all([
    database.subjects.toArray(),
    database.units.toArray(),
  ]);
  const validation = validateUnitInput(input, subjects, units);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();
  const record: UnitRecord = {
    id: createEntityId('unit'),
    ...validation.value,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await database.units.add(record);
  return {ok: true, data: record};
}

export async function updateUnit(
  unitId: string,
  input: UnitInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<UnitRecord>> {
  await database.open();
  const [subjects, units] = await Promise.all([
    database.subjects.toArray(),
    database.units.toArray(),
  ]);
  const current = units.find((u) => u.id === unitId);
  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.unitNotFound],
    };
  }

  const validation = validateUnitInput(input, subjects, units);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const updated: UnitRecord = {
    ...current,
    subjectId: validation.value.subjectId,
    title: validation.value.title,
    order: validation.value.order,
    updatedAt: now.toISOString(),
  };
  await database.units.put(updated);
  return {ok: true, data: updated};
}

export async function deleteUnitCascade(
  unitId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<UnitCascadePlan>> {
  await database.open();
  return database.transaction(
    'rw',
    [database.units, database.lessons],
    async () => {
      const unit = await database.units.get(unitId);
      if (!unit) {
        return {
          ok: false,
          errors: [AR_STRINGS.curriculum.validation.unitNotFound],
        };
      }

      const lessons = await database.lessons
        .where('unitId')
        .equals(unitId)
        .toArray();
      const plan = planUnitCascadeDeletion(unitId, lessons);
      if (plan.lessonIdsToDelete.length > 0) {
        await database.lessons.bulkDelete(plan.lessonIdsToDelete);
      }
      await database.units.delete(unitId);

      return {ok: true, data: plan};
    },
  );
}

export async function createLesson(
  input: LessonInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<LessonRecord>> {
  await database.open();
  const [subjects, units] = await Promise.all([
    database.subjects.toArray(),
    database.units.toArray(),
  ]);
  const validation = validateLessonInput(input, subjects, units);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();
  const record: LessonRecord = {
    id: createEntityId('les'),
    ...validation.value,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await database.lessons.add(record);
  return {ok: true, data: record};
}

export async function updateLesson(
  lessonId: string,
  input: LessonInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<LessonRecord>> {
  await database.open();
  const [current, subjects, units] = await Promise.all([
    database.lessons.get(lessonId),
    database.subjects.toArray(),
    database.units.toArray(),
  ]);

  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.lessonNotFound],
    };
  }

  const validation = validateLessonInput(input, subjects, units);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const preservedPrerequisites =
    input.prerequisiteLessonIds !== undefined
      ? validation.value.prerequisiteLessonIds?.filter((id) => id !== lessonId)
      : current.prerequisiteLessonIds;

  const updated: LessonRecord = {
    ...current,
    subjectId: validation.value.subjectId,
    unitId: validation.value.unitId,
    title: validation.value.title,
    status: validation.value.status,
    importance: validation.value.importance,
    prerequisiteLessonIds:
      preservedPrerequisites && preservedPrerequisites.length > 0
        ? preservedPrerequisites
        : undefined,
    targetDate: validation.value.targetDate,
    targetTime: validation.value.targetTime,
    estimatedMinutes: validation.value.estimatedMinutes,
    notes: validation.value.notes,
    updatedAt: now.toISOString(),
  };
  await database.lessons.put(updated);
  return {ok: true, data: updated};
}

export async function updateLessonStatus(
  lessonId: string,
  status: LessonStatus,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<LessonRecord>> {
  if (!isValidLessonStatus(status)) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.invalidLessonStatus],
    };
  }

  await database.open();
  const current = await database.lessons.get(lessonId);
  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.lessonNotFound],
    };
  }

  const updated: LessonRecord = {
    ...current,
    status,
    updatedAt: now.toISOString(),
  };
  await database.lessons.put(updated);
  return {ok: true, data: updated};
}

export async function deleteLesson(
  lessonId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<{lessonId: string}>> {
  await database.open();
  const existing = await database.lessons.get(lessonId);
  if (!existing) {
    return {
      ok: false,
      errors: [AR_STRINGS.curriculum.validation.lessonNotFound],
    };
  }
  await database.lessons.delete(lessonId);
  return {ok: true, data: {lessonId}};
}
