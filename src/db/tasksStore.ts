import {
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
  type StandardWeekdayIndex,
} from '@/src/domain/cairoCalendar';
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
}

export async function loadTasksSnapshot(
  database: Rga3Database = db,
): Promise<TasksSnapshot> {
  await database.open();
  await ensureDefaultAppSettings(database);

  const [profile, subjects, lessons, tasks, rawLogs, calendarSettingsFromDb] =
    await Promise.all([
      database.studentProfile.get('default'),
      database.subjects.orderBy('createdAt').toArray(),
      database.lessons.toArray(),
      database.tasks.toArray(),
      database.performanceLogs.toArray(),
      readCalendarSettingsFromDatabase(database),
    ]);

  const performanceLogs = rawLogs.sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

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
        lessonStatusAfter: validation.value.lessonStatusAfter,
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
