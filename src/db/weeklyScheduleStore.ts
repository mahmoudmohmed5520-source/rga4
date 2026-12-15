import {
  db,
  ensureDefaultAppSettings,
  readCalendarSettingsFromDatabase,
  type Rga3Database,
  type StoredCalendarSettingsReadout,
} from '@/src/db/database';
import type {StoreActionResult} from '@/src/db/curriculumStore';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  type StandardWeekdayIndex,
} from '@/src/domain/cairoCalendar';
import type {SubjectRecord} from '@/src/domain/curriculum';
import {
  validateClassExceptionInput,
  validateRecurringClassInput,
  type ClassExceptionInput,
  type ClassExceptionRecord,
  type RecurringClassInput,
  type RecurringClassRecord,
} from '@/src/domain/weeklySchedule';
import {AR_STRINGS} from '@/src/i18n/ar';

function createScheduleEntityId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface WeeklyScheduleSnapshot {
  subjects: SubjectRecord[];
  recurringClasses: RecurringClassRecord[];
  exceptions: ClassExceptionRecord[];
  timeZone: string;
  weekStartDay: StandardWeekdayIndex;
  calendarSettingsFromDb: StoredCalendarSettingsReadout;
}

export async function loadWeeklyScheduleSnapshot(
  database: Rga3Database = db,
): Promise<WeeklyScheduleSnapshot> {
  await database.open();
  await ensureDefaultAppSettings(database);

  const [subjects, rawRecurringClasses, exceptions, calendarSettingsFromDb] =
    await Promise.all([
      database.subjects.orderBy('createdAt').toArray(),
      database.recurringClasses.toArray(),
      database.classExceptions.toArray(),
      readCalendarSettingsFromDatabase(database),
    ]);

  const recurringClasses = rawRecurringClasses.sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );

  return {
    subjects,
    recurringClasses,
    exceptions,
    timeZone: calendarSettingsFromDb.timeZone ?? DEFAULT_TIME_ZONE,
    weekStartDay:
      calendarSettingsFromDb.weekStartDay ?? DEFAULT_WEEK_START_DAY,
    calendarSettingsFromDb,
  };
}

export async function createRecurringClass(
  input: RecurringClassInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<RecurringClassRecord>> {
  await database.open();
  const subjects = await database.subjects.toArray();
  const validation = validateRecurringClassInput(input, subjects);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();
  const record: RecurringClassRecord = {
    id: createScheduleEntityId('rec'),
    ...validation.value,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await database.recurringClasses.add(record);
  return {ok: true, data: record};
}

export async function updateRecurringClass(
  recurringClassId: string,
  input: RecurringClassInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<RecurringClassRecord>> {
  await database.open();
  const [current, subjects] = await Promise.all([
    database.recurringClasses.get(recurringClassId),
    database.subjects.toArray(),
  ]);

  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.weeklySchedule.validation.recurringNotFound],
    };
  }

  const validation = validateRecurringClassInput(input, subjects);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const updated: RecurringClassRecord = {
    ...current,
    ...validation.value,
    updatedAt: now.toISOString(),
  };
  await database.recurringClasses.put(updated);
  return {ok: true, data: updated};
}

export async function deleteRecurringClassCascade(
  recurringClassId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<{recurringClassId: string; deletedExceptions: number}>> {
  await database.open();
  return database.transaction(
    'rw',
    [database.recurringClasses, database.classExceptions],
    async () => {
      const existing = await database.recurringClasses.get(recurringClassId);
      if (!existing) {
        return {
          ok: false,
          errors: [AR_STRINGS.weeklySchedule.validation.recurringNotFound],
        };
      }

      const deletedExceptions = await database.classExceptions
        .where('recurringClassId')
        .equals(recurringClassId)
        .delete();
      await database.recurringClasses.delete(recurringClassId);

      return {ok: true, data: {recurringClassId, deletedExceptions}};
    },
  );
}

/**
 * يضيف أو يحدّث استثناءً لموعد واحد (تعديل أو إلغاء) أو يضيف درسًا استثنائيًا ليوم محدد ('added')
 * باستخدام المنطقة الزمنية المحفوظة في appSettings.
 */
export async function upsertClassException(
  input: ClassExceptionInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<ClassExceptionRecord>> {
  await database.open();
  const [subjects, recurringClasses, calendarSettings] = await Promise.all([
    database.subjects.toArray(),
    database.recurringClasses.toArray(),
    readCalendarSettingsFromDatabase(database),
  ]);

  const activeTimeZone = calendarSettings.timeZone ?? DEFAULT_TIME_ZONE;
  const validation = validateClassExceptionInput(
    input,
    subjects,
    recurringClasses,
    activeTimeZone,
  );
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();

  if (
    (validation.value.type === 'cancelled' ||
      validation.value.type === 'modified') &&
    validation.value.recurringClassId
  ) {
    const existingForOccurrence = await database.classExceptions
      .where('recurringClassId')
      .equals(validation.value.recurringClassId)
      .filter((ex) => ex.originalDate === validation.value.originalDate)
      .first();

    const record: ClassExceptionRecord = {
      id: existingForOccurrence?.id ?? createScheduleEntityId('exc'),
      ...validation.value,
      createdAt: existingForOccurrence?.createdAt ?? timestamp,
    };
    await database.classExceptions.put(record);
    return {ok: true, data: record};
  }

  const record: ClassExceptionRecord = {
    id: createScheduleEntityId('exc'),
    ...validation.value,
    createdAt: timestamp,
  };
  await database.classExceptions.add(record);
  return {ok: true, data: record};
}

export async function deleteClassException(
  exceptionId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<{exceptionId: string}>> {
  await database.open();
  const existing = await database.classExceptions.get(exceptionId);
  if (!existing) {
    return {
      ok: false,
      errors: [AR_STRINGS.weeklySchedule.validation.exceptionNotFound],
    };
  }
  await database.classExceptions.delete(exceptionId);
  return {ok: true, data: {exceptionId}};
}
