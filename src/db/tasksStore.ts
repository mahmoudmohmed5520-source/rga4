import {
  APP_SETTING_KEYS,
  db,
  ensureDefaultAppSettings,
  readCalendarSettingsFromDatabase,
  type LessonRecord,
  type LessonStatus,
  type PerformanceLogRecord,
  type Rga3Database,
  type StoredCalendarSettingsReadout,
  type StudentProfileRecord,
  type SubjectRecord,
  type TaskRecord,
} from '@/src/db/database';
import {
  updateLessonStatus,
  type StoreActionResult,
} from '@/src/db/curriculumStore';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  getCairoTodayDateOnly,
  isValidDateOnly,
  type DateOnlyString,
  type StandardWeekdayIndex,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {type RescheduleMove} from '@/src/domain/reschedule';
import {
  isValidTaskStatus,
  validatePostCompletionInput,
  validateTaskInput,
  type PostCompletionInput,
  type TaskInput,
  type TaskStatus,
} from '@/src/domain/tasks';
import {AR_STRINGS} from '@/src/i18n/ar';

function createTaskEntityId(prefix: string): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface TasksSnapshot {
  profile: StudentProfileRecord | null;
  subjects: SubjectRecord[];
  lessons: LessonRecord[];
  tasks: TaskRecord[];
  performanceLogs: PerformanceLogRecord[];
  timeZone: string;
  weekStartDay: StandardWeekdayIndex;
  calendarSettingsFromDb: StoredCalendarSettingsReadout;
  rescheduleDismissedDate: DateOnlyString | null;
}

export async function loadTasksSnapshot(
  database: Rga3Database = db,
): Promise<TasksSnapshot> {
  await database.open();
  await ensureDefaultAppSettings(database);

  const [
    profile,
    subjects,
    lessons,
    tasks,
    rawLogs,
    calendarSettingsFromDb,
    dismissedSetting,
  ] = await Promise.all([
    database.studentProfile.get('default'),
    database.subjects.orderBy('createdAt').toArray(),
    database.lessons.toArray(),
    database.tasks.toArray(),
    database.performanceLogs.toArray(),
    readCalendarSettingsFromDatabase(database),
    database.appSettings.get(APP_SETTING_KEYS.rescheduleDismissedDate),
  ]);

  const performanceLogs = rawLogs.sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  const rawDismissed = dismissedSetting?.value;
  const rescheduleDismissedDate =
    typeof rawDismissed === 'string' && isValidDateOnly(rawDismissed)
      ? rawDismissed
      : null;

  return {
    profile: profile ?? null,
    subjects,
    lessons,
    tasks,
    performanceLogs,
    timeZone: calendarSettingsFromDb.timeZone ?? DEFAULT_TIME_ZONE,
    weekStartDay:
      calendarSettingsFromDb.weekStartDay ?? DEFAULT_WEEK_START_DAY,
    calendarSettingsFromDb,
    rescheduleDismissedDate,
  };
}

export async function createTask(
  input: TaskInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<TaskRecord>> {
  await database.open();
  const [subjects, lessons, calendarSettings] = await Promise.all([
    database.subjects.toArray(),
    database.lessons.toArray(),
    readCalendarSettingsFromDatabase(database),
  ]);

  const activeTimeZone = calendarSettings.timeZone ?? DEFAULT_TIME_ZONE;
  const validation = validateTaskInput(input, subjects, lessons, activeTimeZone);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const timestamp = now.toISOString();
  const record: TaskRecord = {
    id: createTaskEntityId('tsk'),
    ...validation.value,
    status: 'pending',
    deferCount: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await database.tasks.add(record);
  return {ok: true, data: record};
}

export async function updateTask(
  taskId: string,
  input: TaskInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<TaskRecord>> {
  await database.open();
  const [current, subjects, lessons, calendarSettings] = await Promise.all([
    database.tasks.get(taskId),
    database.subjects.toArray(),
    database.lessons.toArray(),
    readCalendarSettingsFromDatabase(database),
  ]);

  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.tasks.validation.taskNotFound],
    };
  }

  const activeTimeZone = calendarSettings.timeZone ?? DEFAULT_TIME_ZONE;
  const validation = validateTaskInput(input, subjects, lessons, activeTimeZone);
  if (!validation.ok) {
    return {ok: false, errors: validation.errors};
  }

  const updated: TaskRecord = {
    ...current,
    title: validation.value.title,
    type: validation.value.type,
    subjectId: validation.value.subjectId,
    lessonId: validation.value.lessonId,
    dueDate: validation.value.dueDate,
    dueTime: validation.value.dueTime,
    estimatedMinutes: validation.value.estimatedMinutes,
    notes: validation.value.notes,
    updatedAt: now.toISOString(),
  };
  await database.tasks.put(updated);
  return {ok: true, data: updated};
}

export async function updateTaskStatus(
  taskId: string,
  status: TaskStatus,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<TaskRecord>> {
  if (!isValidTaskStatus(status)) {
    return {
      ok: false,
      errors: [AR_STRINGS.tasks.validation.invalidStatus],
    };
  }

  await database.open();
  const current = await database.tasks.get(taskId);
  if (!current) {
    return {
      ok: false,
      errors: [AR_STRINGS.tasks.validation.taskNotFound],
    };
  }

  const timestamp = now.toISOString();
  const baseDeferCount =
    typeof current.deferCount === 'number'
      ? current.deferCount
      : current.status === 'deferred'
        ? 1
        : 0;
  const nextDeferCount =
    status === 'deferred' && current.status !== 'deferred'
      ? baseDeferCount + 1
      : baseDeferCount;

  const updated: TaskRecord = {
    ...current,
    status,
    deferCount: nextDeferCount,
    completedAt: status === 'completed' ? (current.completedAt ?? timestamp) : undefined,
    updatedAt: timestamp,
  };
  await database.tasks.put(updated);
  return {ok: true, data: updated};
}

export interface CompleteTaskResult {
  task: TaskRecord;
  performanceLog: PerformanceLogRecord;
  updatedLesson: LessonRecord | null;
}

/**
 * يُتم المهمة ويحفظ سجل ذاكرة الأداء في performanceLogs (للتسجيل فقط دون استخدام في التخطيط الآن)،
 * ويحدّث حالة الدرس المرتبط بالحالة التي اختارها الطالب صراحةً داخل معاملة Dexie واحدة.
 */
export async function completeTaskWithFollowUp(
  taskId: string,
  followUpInput: PostCompletionInput,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<CompleteTaskResult>> {
  await database.open();
  const calendarSettings = await readCalendarSettingsFromDatabase(database);
  const activeTimeZone = calendarSettings.timeZone ?? DEFAULT_TIME_ZONE;

  return database.transaction(
    'rw',
    [database.tasks, database.lessons, database.performanceLogs],
    async () => {
      const task = await database.tasks.get(taskId);
      if (!task) {
        return {
          ok: false,
          errors: [AR_STRINGS.tasks.validation.taskNotFound],
        };
      }

      const linkedLesson = task.lessonId
        ? await database.lessons.get(task.lessonId)
        : undefined;
      const hasLinkedLesson = Boolean(linkedLesson);

      const validation = validatePostCompletionInput(
        followUpInput,
        hasLinkedLesson,
      );
      if (!validation.ok) {
        return {ok: false, errors: validation.errors};
      }

      const timestamp = now.toISOString();
      const updatedTask: TaskRecord = {
        ...task,
        status: 'completed',
        completedAt: timestamp,
        updatedAt: timestamp,
      };
      await database.tasks.put(updatedTask);

      let updatedLesson: LessonRecord | null = null;
      if (linkedLesson && validation.value.lessonStatusAfter) {
        updatedLesson = {
          ...linkedLesson,
          status: validation.value.lessonStatusAfter,
          updatedAt: timestamp,
        };
        await database.lessons.put(updatedLesson);
      }

      const performanceLog: PerformanceLogRecord = {
        id: createTaskEntityId('log'),
        subjectId: task.subjectId ?? linkedLesson?.subjectId,
        lessonId: linkedLesson?.id,
        taskId: task.id,
        logDate: getCairoTodayDateOnly(now, activeTimeZone),
        actualMinutes: validation.value.actualMinutes,
        lessonStatusAfter: updatedLesson ? updatedLesson.status : undefined,
        understood: validation.value.understood,
        neededReexplanation: validation.value.neededReexplanation,
        wroteNotes: validation.value.wroteNotes,
        solvedExercises: validation.value.solvedExercises,
        unclearPoint: validation.value.unclearPoint,
        needsReview: validation.value.needsReview,
        createdAt: timestamp,
      };
      await database.performanceLogs.add(performanceLog);

      return {
        ok: true,
        data: {
          task: updatedTask,
          performanceLog,
          updatedLesson,
        },
      };
    },
  );
}

/**
 * يعيد استخدام دالة updateLessonStatus المعتمدة دون تعديل منطق المواد أو الدروس.
 */
export async function updateTaskLinkedLessonStatus(
  lessonId: string,
  status: LessonStatus,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<LessonRecord>> {
  return updateLessonStatus(lessonId, status, database, now);
}

export async function deleteTask(
  taskId: string,
  database: Rga3Database = db,
): Promise<StoreActionResult<{taskId: string}>> {
  await database.open();
  const existing = await database.tasks.get(taskId);
  if (!existing) {
    return {
      ok: false,
      errors: [AR_STRINGS.tasks.validation.taskNotFound],
    };
  }
  await database.tasks.delete(taskId);
  return {ok: true, data: {taskId}};
}

export interface RescheduleUndoEntry {
  taskId: string;
  title: string;
  previousDueDate?: DateOnlyString;
  previousDueTime?: TimeOnlyString;
}

export interface AppliedRescheduleSnapshot {
  appliedCount: number;
  skippedCount: number;
  previousEntries: RescheduleUndoEntry[];
  appliedAt: string;
}

export type ApplyRescheduleResult = StoreActionResult<AppliedRescheduleSnapshot>;

export interface UndoRescheduleData {
  restoredCount: number;
  skippedCount: number;
}

export type UndoRescheduleResult = StoreActionResult<UndoRescheduleData>;

/**
 * يطبّق خطة إعادة الجدولة المعتمدة من الطالب داخل معاملة Dexie واحدة:
 * - يحدّث dueDate إلى التاريخ الجديد (YYYY-MM-DD) ويمسح dueTime القديمة.
 * - لا يغيّر deferCount أو status إطلاقًا (قرار المالك).
 * - يتخطى الامتحانات والمهام المكتملة أو المحذوفة بأمان.
 */
export async function applyReschedulePlan(
  moves: readonly Pick<RescheduleMove, 'taskId' | 'toDate'>[],
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<ApplyRescheduleResult> {
  for (const move of moves) {
    if (!isValidDateOnly(move.toDate)) {
      return {
        ok: false,
        errors: [AR_STRINGS.tasks.validation.invalidDueDate],
      };
    }
  }

  await database.open();
  const timestamp = now.toISOString();

  return database.transaction('rw', database.tasks, async () => {
    const previousEntries: RescheduleUndoEntry[] = [];
    let appliedCount = 0;
    let skippedCount = 0;

    for (const move of moves) {
      const current = await database.tasks.get(move.taskId);
      if (
        !current ||
        current.status === 'completed' ||
        current.type === 'exam'
      ) {
        skippedCount += 1;
        continue;
      }

      previousEntries.push({
        taskId: current.id,
        title: current.title,
        previousDueDate: current.dueDate,
        previousDueTime: current.dueTime,
      });

      const updated: TaskRecord = {
        ...current,
        dueDate: move.toDate,
        dueTime: undefined,
        updatedAt: timestamp,
      };
      await database.tasks.put(updated);
      appliedCount += 1;
    }

    return {
      ok: true,
      data: {
        appliedCount,
        skippedCount,
        previousEntries,
        appliedAt: timestamp,
      },
    };
  });
}

/**
 * يتراجع عن آخر إعادة جدولة مطبّقة في الجلسة الحالية ويعيد التواريخ والأوقات الأصلية
 * داخل معاملة Dexie واحدة دون تغيير deferCount أو status، مع تخطي المحذوف أو المكتمل أو الامتحان.
 */
export async function undoReschedulePlan(
  entries: readonly RescheduleUndoEntry[],
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<UndoRescheduleResult> {
  for (const entry of entries) {
    if (
      entry.previousDueDate !== undefined &&
      !isValidDateOnly(entry.previousDueDate)
    ) {
      return {
        ok: false,
        errors: [AR_STRINGS.tasks.validation.invalidDueDate],
      };
    }
  }

  await database.open();
  const timestamp = now.toISOString();

  return database.transaction('rw', database.tasks, async () => {
    let restoredCount = 0;
    let skippedCount = 0;

    for (const entry of entries) {
      const current = await database.tasks.get(entry.taskId);
      if (
        !current ||
        current.status === 'completed' ||
        current.type === 'exam'
      ) {
        skippedCount += 1;
        continue;
      }

      const updated: TaskRecord = {
        ...current,
        dueDate: entry.previousDueDate,
        dueTime: entry.previousDueTime,
        updatedAt: timestamp,
      };
      await database.tasks.put(updated);
      restoredCount += 1;
    }

    return {
      ok: true,
      data: {
        restoredCount,
        skippedCount,
      },
    };
  });
}

/**
 * يحفظ تاريخ إغلاق/رفض بطاقة إعادة الجدولة في جدول appSettings لعدم إظهارها مجددًا اليوم.
 */
export async function dismissRescheduleForDate(
  date: DateOnlyString,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<StoreActionResult<{date: DateOnlyString}>> {
  if (!isValidDateOnly(date)) {
    return {
      ok: false,
      errors: [AR_STRINGS.tasks.validation.invalidDueDate],
    };
  }
  await database.open();
  await database.appSettings.put({
    key: APP_SETTING_KEYS.rescheduleDismissedDate,
    value: date,
    updatedAt: now.toISOString(),
  });
  return {ok: true, data: {date}};
}

/**
 * يمسح تاريخ إغلاق بطاقة إعادة الجدولة من appSettings عند طلب إعادة فتحها اليوم.
 */
export async function clearRescheduleDismissal(
  database: Rga3Database = db,
): Promise<StoreActionResult<{cleared: true}>> {
  await database.open();
  await database.appSettings.delete(APP_SETTING_KEYS.rescheduleDismissedDate);
  return {ok: true, data: {cleared: true}};
}
