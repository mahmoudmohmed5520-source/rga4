import Dexie, {type Table} from 'dexie';
import {
  getCairoTodayDateOnly,
  type DateOnlyString,
  type EgyptianWeekdayIndex,
  type TimeOnlyString,
} from '@/src/domain/cairoCalendar';

export const APP_OFFICIAL_NAME = 'RGA3 — راجع';
export const DATABASE_NAME = 'rga3_database';
export const SCHEMA_VERSION = 1;

const EXCLUDED_EXPORT_SETTING_KEYS = new Set(['geminiApiKey']);

export const LESSON_STATUSES = [
  'لم يبدأ',
  'قيد الدراسة',
  'تمت مشاهدة المحاضرة',
  'تمت المذاكرة والفهم',
  'تم حل التدريبات',
  'يحتاج إلى مراجعة',
  'مكتمل ومتقن',
] as const;

export type LessonStatus = (typeof LESSON_STATUSES)[number];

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
  difficulty?: 'easy' | 'medium' | 'hard';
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
  targetDate?: DateOnlyString;
  targetTime?: TimeOnlyString;
  estimatedMinutes?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringClassRecord {
  id: string;
  subjectId: string;
  lessonTitle: string;
  teacherName?: string;
  daysOfWeek: EgyptianWeekdayIndex[];
  time?: TimeOnlyString;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassExceptionRecord {
  id: string;
  recurringClassId?: string;
  type: 'modified' | 'cancelled' | 'added';
  originalDate: DateOnlyString;
  overrideDate?: DateOnlyString;
  subjectId?: string;
  lessonTitle?: string;
  time?: TimeOnlyString;
  notes?: string;
  createdAt: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  type: 'task' | 'homework' | 'exam';
  subjectId?: string;
  lessonId?: string;
  dueDate: DateOnlyString;
  dueTime?: TimeOnlyString;
  status: 'pending' | 'completed' | 'deferred';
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
    // ترقية الإصدارات مستقبلًا (المهمة 2/المرحلة 2 البطاقات، المرحلة 4 جلسات التركيز) تتم بإضافة version(N)
    this.version(SCHEMA_VERSION).stores({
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
    return 'مساحة التخزين المتاحة للمتصفح ممتلئة. يُرجى تفريغ مساحة أو تصدير نسخة احتياطية فورًا.';
  }
  if (errName === 'SecurityError' || errName === 'InvalidStateError') {
    return 'تعذّر فتح قاعدة البيانات المحلية IndexedDB (قد يكون المتصفح في وضع التصفح الخاص أو يمنع التخزين المحلي).';
  }
  return 'حدث خطأ أثناء تهيئة قاعدة البيانات المحلية IndexedDB. تحقق من إعدادات المتصفح دون فقدان بقية الواجهة.';
}

export async function initializeDatabase(
  database: Rga3Database = db,
): Promise<DatabaseInitResult> {
  try {
    await database.open();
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
    exportedCairoDate: getCairoTodayDateOnly(now),
    tableCount: database.tables.length,
    totalRecords,
    tables,
  };
}

export async function exportDatabaseSnapshot(
  now: Date = new Date(),
): Promise<DatabaseBackupSnapshot> {
  await db.open();
  return collectDatabaseSnapshot(db, now);
}
