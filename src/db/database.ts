import Dexie, {type Table} from 'dexie';
import {
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEK_START_DAY,
  getCairoTodayDateOnly,
  type DateOnlyString,
  type StandardWeekdayIndex,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';
import {
  DEFAULT_LESSON_IMPORTANCE,
  LESSON_IMPORTANCES,
  LESSON_STATUSES,
  type LessonImportance,
  type LessonRecord,
  type LessonStatus,
  type StudentProfileRecord,
  type SubjectRecord,
  type UnitRecord,
} from '@/src/domain/curriculum';
import {
  type ClassExceptionRecord,
  type RecurringClassRecord,
} from '@/src/domain/weeklySchedule';
import {
  DEFAULT_APP_THEME,
  isValidAppTheme,
  normalizeAppTheme,
  type AppTheme,
} from '@/src/domain/theme';
import {AR_STRINGS} from '@/src/i18n/ar';

export {
  DEFAULT_LESSON_IMPORTANCE,
  LESSON_IMPORTANCES,
  LESSON_STATUSES,
  type ClassExceptionRecord,
  type LessonImportance,
  type LessonRecord,
  type LessonStatus,
  type RecurringClassRecord,
  type StudentProfileRecord,
  type SubjectRecord,
  type UnitRecord,
};

export const APP_OFFICIAL_NAME = AR_STRINGS.app.name;
export const DATABASE_NAME = 'rga3_database';
export const SCHEMA_VERSION = 2;

export const APP_SETTING_KEYS = {
  timeZone: 'timeZone',
  weekStartDay: 'weekStartDay',
  theme: 'theme',
  rescheduleDismissedDate: 'rescheduleDismissedDate',
} as const;

export interface DefaultCalendarSettings {
  timeZone: string;
  weekStartDay: StandardWeekdayIndex;
  theme: AppTheme;
}

export const DEFAULT_APP_SETTINGS: DefaultCalendarSettings = {
  timeZone: DEFAULT_TIME_ZONE,
  weekStartDay: DEFAULT_WEEK_START_DAY,
  theme: DEFAULT_APP_THEME,
};

const EXCLUDED_EXPORT_SETTING_KEYS = new Set(['geminiApiKey']);

export interface TaskRecord {
  id: string;
  title: string;
  type: 'task' | 'homework' | 'exam';
  subjectId?: string;
  lessonId?: string;
  dueDate?: DateOnlyString;
  dueTime?: TimeOnlyString;
  status: 'pending' | 'completed' | 'deferred';
  deferCount?: number;
  isExtra?: boolean;
  estimatedMinutes?: number;
  priorityOrder?: number;
  notes?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * سجل ذاكرة الأداء: يُسجَّل في المرحلة الأولى فقط (الوقت الفعلي وحالة الدرس وأسئلة المتابعة)
 * دون استخدامه في خوارزميات التخطيط الذكي قبل المرحلة الثالثة.
 */
export interface PerformanceLogRecord {
  id: string;
  subjectId?: string;
  lessonId?: string;
  taskId?: string;
  logDate: DateOnlyString;
  actualMinutes: number;
  lessonStatusAfter?: LessonStatus;
  understood?: boolean;
  neededReexplanation?: boolean;
  wroteNotes?: boolean;
  solvedExercises?: boolean;
  unclearPoint?: string;
  needsReview?: boolean;
  createdAt: string;
}

export interface AppSettingRecord {
  key: string;
  value: unknown;
  updatedAt: string;
}

export class Rga3Database extends Dexie {
  studentProfile!: Table<StudentProfileRecord, string>;
  subjects!: Table<SubjectRecord, string>;
  units!: Table<UnitRecord, string>;
  lessons!: Table<LessonRecord, string>;
  recurringClasses!: Table<RecurringClassRecord, string>;
  classExceptions!: Table<ClassExceptionRecord, string>;
  tasks!: Table<TaskRecord, string>;
  performanceLogs!: Table<PerformanceLogRecord, string>;
  appSettings!: Table<AppSettingRecord, string>;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    // الإصدار 1: يُحفظ كما هو لضمان الترقية السلسة لبيانات المستخدمين الحاليين
    this.version(1).stores({
      studentProfile: 'id',
      subjects: 'id, name, createdAt',
      units: 'id, subjectId, order, [subjectId+order]',
      lessons: 'id, subjectId, unitId, status, targetDate',
      recurringClasses: 'id, subjectId, *daysOfWeek',
      classExceptions: 'id, recurringClassId, originalDate, overrideDate, type',
      tasks: 'id, subjectId, lessonId, type, status, dueDate, priorityOrder',
      performanceLogs: 'id, subjectId, lessonId, taskId, logDate, createdAt',
      appSettings: 'key',
    });

    // الإصدار 2 (المهمة 8أ): إضافة فهرس أهمية الدرس وحقل prerequisiteLessonIds الاختياري وعدّاد التأجيل التلقائي
    this.version(SCHEMA_VERSION)
      .stores({
        studentProfile: 'id',
        subjects: 'id, name, createdAt',
        units: 'id, subjectId, order, [subjectId+order]',
        lessons: 'id, subjectId, unitId, status, targetDate, importance',
        recurringClasses: 'id, subjectId, *daysOfWeek',
        classExceptions: 'id, recurringClassId, originalDate, overrideDate, type',
        tasks: 'id, subjectId, lessonId, type, status, dueDate, priorityOrder',
        performanceLogs: 'id, subjectId, lessonId, taskId, logDate, createdAt',
        appSettings: 'key',
      })
      .upgrade(async (tx) => {
        await tx
          .table('lessons')
          .toCollection()
          .modify((lesson: LessonRecord) => {
            if (!lesson.importance) {
              lesson.importance = DEFAULT_LESSON_IMPORTANCE;
            }
          });

        await tx
          .table('tasks')
          .toCollection()
          .modify((task: TaskRecord) => {
            if (typeof task.deferCount !== 'number') {
              task.deferCount = task.status === 'deferred' ? 1 : 0;
            }
          });
      });
  }
}

export const db = new Rga3Database();

export interface DatabaseInitResult {
  ok: boolean;
  databaseName: string;
  schemaVersion: number;
  tableNames: string[];
  errorMessage?: string;
}

export function formatStorageErrorMessage(error: unknown): string {
  const errName = error instanceof Error ? error.name : '';
  if (errName === 'QuotaExceededError') {
    return AR_STRINGS.db.quotaExceededError;
  }
  if (errName === 'SecurityError' || errName === 'InvalidStateError') {
    return AR_STRINGS.db.blockedOrPrivateError;
  }
  return AR_STRINGS.db.genericOpenError;
}

export interface AppSettingsStoreLike {
  get: (key: string) => Promise<AppSettingRecord | undefined>;
  put: (item: AppSettingRecord) => Promise<string>;
}

/**
 * يضيف القيم الافتراضية للمنطقة الزمنية (Africa/Cairo) وبداية الأسبوع (السبت = 6)
 * داخل جدول appSettings عند غيابها فقط دون الكتابة فوق اختيارات المستخدم الحالية.
 */
export async function ensureDefaultAppSettingsInStore(
  store: AppSettingsStoreLike,
  now: Date = new Date(),
): Promise<{addedKeys: string[]}> {
  const timestamp = now.toISOString();
  const addedKeys: string[] = [];

  const existingTimeZone = await store.get(APP_SETTING_KEYS.timeZone);
  if (!existingTimeZone) {
    await store.put({
      key: APP_SETTING_KEYS.timeZone,
      value: DEFAULT_APP_SETTINGS.timeZone,
      updatedAt: timestamp,
    });
    addedKeys.push(APP_SETTING_KEYS.timeZone);
  }

  const existingWeekStartDay = await store.get(APP_SETTING_KEYS.weekStartDay);
  if (!existingWeekStartDay) {
    await store.put({
      key: APP_SETTING_KEYS.weekStartDay,
      value: DEFAULT_APP_SETTINGS.weekStartDay,
      updatedAt: timestamp,
    });
    addedKeys.push(APP_SETTING_KEYS.weekStartDay);
  }

  const existingTheme = await store.get(APP_SETTING_KEYS.theme);
  if (!existingTheme) {
    await store.put({
      key: APP_SETTING_KEYS.theme,
      value: DEFAULT_APP_SETTINGS.theme,
      updatedAt: timestamp,
    });
    addedKeys.push(APP_SETTING_KEYS.theme);
  }

  return {addedKeys};
}

export async function ensureDefaultAppSettings(
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<{addedKeys: string[]}> {
  return database.transaction('rw', database.appSettings, () =>
    ensureDefaultAppSettingsInStore(database.appSettings, now),
  );
}

export interface StoredCalendarSettingsReadout {
  timeZone: string | null;
  weekStartDay: StandardWeekdayIndex | null;
}

/**
 * يقرأ قيمتي المنطقة الزمنية وبداية الأسبوع المحفوظتين فعليًا في جدول appSettings
 * دون الرجوع للثوابت الافتراضية عند غيابهما.
 */
export async function readCalendarSettingsFromDatabase(
  database: Rga3Database = db,
): Promise<StoredCalendarSettingsReadout> {
  await database.open();
  const [timeZoneRecord, weekStartRecord] = await Promise.all([
    database.appSettings.get(APP_SETTING_KEYS.timeZone),
    database.appSettings.get(APP_SETTING_KEYS.weekStartDay),
  ]);

  const timeZone =
    timeZoneRecord && typeof timeZoneRecord.value === 'string'
      ? timeZoneRecord.value
      : null;

  const weekStartValue = weekStartRecord?.value;
  const weekStartDay =
    typeof weekStartValue === 'number' &&
    Number.isInteger(weekStartValue) &&
    weekStartValue >= 0 &&
    weekStartValue <= 6
      ? (weekStartValue as StandardWeekdayIndex)
      : null;

  return {timeZone, weekStartDay};
}

/**
 * يقرأ المظهر المحفوظ فعليًا في جدول appSettings ويعود إلى الوضع الغامق افتراضيًا عند غيابه.
 */
export async function readThemeSettingFromDatabase(
  database: Rga3Database = db,
): Promise<AppTheme> {
  await database.open();
  const record = await database.appSettings.get(APP_SETTING_KEYS.theme);
  return isValidAppTheme(record?.value) ? record.value : DEFAULT_APP_THEME;
}

/**
 * يحفظ اختيار المظهر (غامق / فاتح) في جدول appSettings بقاعدة IndexedDB.
 */
export async function saveThemeSettingInDatabase(
  theme: AppTheme,
  database: Rga3Database = db,
  now: Date = new Date(),
): Promise<AppTheme> {
  const normalized = normalizeAppTheme(theme);
  await database.open();
  await database.appSettings.put({
    key: APP_SETTING_KEYS.theme,
    value: normalized,
    updatedAt: now.toISOString(),
  });
  return normalized;
}

export async function initializeDatabase(
  database: Rga3Database = db,
): Promise<DatabaseInitResult> {
  try {
    await database.open();
    await ensureDefaultAppSettings(database);
    return {
      ok: true,
      databaseName: database.name,
      schemaVersion: database.verno,
      tableNames: database.tables.map((table) => table.name),
    };
  } catch (error) {
    return {
      ok: false,
      databaseName: database.name,
      schemaVersion: database.verno,
      tableNames: database.tables.map((table) => table.name),
      errorMessage: formatStorageErrorMessage(error),
    };
  }
}

export interface ExportableTableLike {
  name: string;
  toArray: () => Promise<unknown[]>;
}

export interface ExportableDatabaseLike {
  verno: number;
  tables: readonly ExportableTableLike[];
}

export interface DatabaseBackupSnapshot {
  app: typeof APP_OFFICIAL_NAME;
  schemaVersion: number;
  exportedAt: string;
  exportedCairoDate: DateOnlyString;
  tableCount: number;
  totalRecords: number;
  tables: Record<string, unknown[]>;
}

/**
 * دالة التصدير الأساسية: تمر تلقائيًا على كل جداول Dexie عبر database.tables
 * دون قائمة جداول مكتوبة يدويًا، حتى تدخل أي جداول مستقبلية في النسخة الاحتياطية تلقائيًا.
 */
export async function collectDatabaseSnapshot(
  database: ExportableDatabaseLike,
  now: Date = new Date(),
  timeZone: string = DEFAULT_TIME_ZONE,
): Promise<DatabaseBackupSnapshot> {
  const tables: Record<string, unknown[]> = {};
  let totalRecords = 0;

  for (const table of database.tables) {
    const rawRows = await table.toArray();
    const sanitizedRows =
      table.name === 'appSettings'
        ? rawRows.filter((row) => {
            if (row && typeof row === 'object' && 'key' in row) {
              return !EXCLUDED_EXPORT_SETTING_KEYS.has(
                String((row as {key: unknown}).key),
              );
            }
            return true;
          })
        : rawRows;

    tables[table.name] = sanitizedRows;
    totalRecords += sanitizedRows.length;
  }

  return {
    app: APP_OFFICIAL_NAME,
    schemaVersion: database.verno,
    exportedAt: now.toISOString(),
    exportedCairoDate: getCairoTodayDateOnly(now, timeZone),
    tableCount: database.tables.length,
    totalRecords,
    tables,
  };
}

export async function exportDatabaseSnapshot(
  now: Date = new Date(),
  database: Rga3Database = db,
): Promise<DatabaseBackupSnapshot> {
  await database.open();
  return collectDatabaseSnapshot(database, now);
}
