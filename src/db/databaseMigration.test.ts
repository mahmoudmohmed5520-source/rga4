import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import {afterEach, describe, expect, it} from 'vitest';
import {
  createLesson,
  createSubject,
  updateLesson,
} from '@/src/db/curriculumStore';
import {Rga3Database, SCHEMA_VERSION} from '@/src/db/database';
import {createTask, loadTasksSnapshot, updateTask, updateTaskStatus} from '@/src/db/tasksStore';
import {AR_STRINGS} from '@/src/i18n/ar';

const dbNamesToClean: string[] = [];

function nextDbName(suffix: string): string {
  const name = `rga3_migration_${suffix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  dbNamesToClean.push(name);
  return name;
}

describe('ترحيل Dexie من الإصدار 1 إلى الإصدار 2 وحفظ الحقول الجديدة (المهمة 8أ)', () => {
  afterEach(async () => {
    while (dbNamesToClean.length > 0) {
      const name = dbNamesToClean.pop()!;
      await Dexie.delete(name);
    }
  });

  it('يرقّي قاعدة بيانات حقيقية من الإصدار 1 إلى الإصدار 2 دون فقدان البيانات ويضبط القيم الافتراضية', async () => {
    const dbName = nextDbName('v1_to_v2');

    // إنشاء قاعدة بيانات الإصدار 1 بالمخطط القديم تمامًا وتعبئتها بسجلات حقيقية
    const legacyDb = new Dexie(dbName);
    legacyDb.version(1).stores({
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

    await legacyDb.open();
    await legacyDb.table('studentProfile').add({
      id: 'default',
      stage: 'المرحلة الثانوية',
      grade: 'الصف الثالث الثانوي',
      educationSystem: 'عام',
      dailyTargetMinutes: 120,
      weeklyGoalHours: 14,
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    await legacyDb.table('subjects').add({
      id: 'sub-1',
      name: 'الفيزياء',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    await legacyDb.table('units').add({
      id: 'unit-1',
      subjectId: 'sub-1',
      title: 'الفصل الأول',
      order: 1,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    await legacyDb.table('lessons').add({
      id: 'les-1',
      subjectId: 'sub-1',
      unitId: 'unit-1',
      title: 'قانون أوم',
      status: AR_STRINGS.curriculum.lessonStatuses.lectureWatched,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    await legacyDb.table('tasks').bulkAdd([
      {
        id: 'tsk-pending',
        title: 'مهمة عادية قديمة',
        type: 'task',
        subjectId: 'sub-1',
        dueDate: '2026-12-16',
        status: 'pending',
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'tsk-deferred',
        title: 'مهمة مؤجلة قديمة',
        type: 'homework',
        subjectId: 'sub-1',
        dueDate: '2026-12-15',
        status: 'deferred',
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
    ]);
    await legacyDb.table('appSettings').add({
      key: 'timeZone',
      value: 'Africa/Cairo',
      updatedAt: '2026-12-01T10:00:00.000Z',
    });
    legacyDb.close();

    // فتح القاعدة عبر Rga3Database بالإصدار 2
    const upgradedDb = new Rga3Database(dbName);
    await upgradedDb.open();

    expect(upgradedDb.verno).toBe(SCHEMA_VERSION);
    expect(upgradedDb.verno).toBe(2);

    const profile = await upgradedDb.studentProfile.get('default');
    expect(profile?.weeklyGoalHours).toBe(14);
    expect((await upgradedDb.subjects.get('sub-1'))?.name).toBe('الفيزياء');
    expect((await upgradedDb.units.get('unit-1'))?.title).toBe('الفصل الأول');

    const lesson = await upgradedDb.lessons.get('les-1');
    expect(lesson?.title).toBe('قانون أوم');
    expect(lesson?.importance).toBe('normal');
    expect(lesson?.prerequisiteLessonIds).toBeUndefined();

    const pendingTask = await upgradedDb.tasks.get('tsk-pending');
    expect(pendingTask?.deferCount).toBe(0);

    const deferredTask = await upgradedDb.tasks.get('tsk-deferred');
    expect(deferredTask?.deferCount).toBe(1);

    // التحقق من عمل فهرس importance الجديد
    const normalLessons = await upgradedDb.lessons
      .where('importance')
      .equals('normal')
      .toArray();
    expect(normalLessons).toHaveLength(1);

    upgradedDb.close();
  });

  it('يحافظ updateLesson على prerequisiteLessonIds عند عدم تمريرها ويزيل معرّف الدرس نفسه عند تمريره', async () => {
    const dbName = nextDbName('lesson_prereqs');
    const testDb = new Rga3Database(dbName);
    await testDb.open();

    const sub = await createSubject({name: 'الكيمياء'}, testDb);
    if (!sub.ok) throw new Error('فشل إنشاء المادة');

    const base = await createLesson(
      {subjectId: sub.data.id, title: 'الدرس الأساسي'},
      testDb,
    );
    if (!base.ok) throw new Error('فشل إنشاء الدرس الأساسي');

    const next = await createLesson(
      {
        subjectId: sub.data.id,
        title: 'الدرس اللاحق',
        importance: 'important',
        prerequisiteLessonIds: [base.data.id],
      },
      testDb,
    );
    if (!next.ok) throw new Error('فشل إنشاء الدرس اللاحق');
    expect(next.data.importance).toBe('important');
    expect(next.data.prerequisiteLessonIds).toEqual([base.data.id]);

    // تعديل بدون تمرير prerequisiteLessonIds -> يجب الحفاظ عليها
    const edited = await updateLesson(
      next.data.id,
      {
        subjectId: sub.data.id,
        title: 'الدرس اللاحق المعدّل',
        importance: 'light',
      },
      testDb,
    );
    expect(edited.ok).toBe(true);
    if (!edited.ok) return;
    expect(edited.data.importance).toBe('light');
    expect(edited.data.prerequisiteLessonIds).toEqual([base.data.id]);

    // تمرير معرّف الدرس نفسه -> يُزال تلقائيًا
    const selfFiltered = await updateLesson(
      next.data.id,
      {
        subjectId: sub.data.id,
        title: 'الدرس اللاحق المعدّل',
        prerequisiteLessonIds: [next.data.id, base.data.id],
      },
      testDb,
    );
    expect(selfFiltered.ok).toBe(true);
    if (!selfFiltered.ok) return;
    expect(selfFiltered.data.prerequisiteLessonIds).toEqual([base.data.id]);

    testDb.close();
  });

  it('يزيد updateTaskStatus عدّاد التأجيل deferCount تلقائيًا عند الانتقال إلى deferred فقط (0→1→1→1→2→3)', async () => {
    const dbName = nextDbName('defer_count');
    const testDb = new Rga3Database(dbName);
    await testDb.open();

    const created = await createTask(
      {title: 'مهمة اختبار التأجيل', type: 'task', dueDate: '2026-12-16'},
      testDb,
    );
    if (!created.ok) throw new Error('فشل إنشاء المهمة');
    expect(created.data.deferCount).toBe(0);

    const d1 = await updateTaskStatus(created.data.id, 'deferred', testDb);
    expect(d1.ok && d1.data.deferCount).toBe(1);

    // إعادة تعيين نفس الحالة deferred لا تزيد العدّاد
    const d1Again = await updateTaskStatus(created.data.id, 'deferred', testDb);
    expect(d1Again.ok && d1Again.data.deferCount).toBe(1);

    // الإعادة للانتظار تحفظ العدّاد كما هو
    const reopened = await updateTaskStatus(created.data.id, 'pending', testDb);
    expect(reopened.ok && reopened.data.deferCount).toBe(1);

    const d2 = await updateTaskStatus(created.data.id, 'deferred', testDb);
    expect(d2.ok && d2.data.deferCount).toBe(2);

    const completed = await updateTaskStatus(created.data.id, 'completed', testDb);
    expect(completed.ok && completed.data.deferCount).toBe(2);

    const d3 = await updateTaskStatus(created.data.id, 'deferred', testDb);
    expect(d3.ok && d3.data.deferCount).toBe(3);

    testDb.close();
  });

  it('يحفظ المهمة والواجب بلا تاريخ في Dexie v2 دون الحاجة لترقية للإصدار 3 ويسمح بتعديل التاريخ أو مسحه', async () => {
    const dbName = nextDbName('undated_tasks');
    const testDb = new Rga3Database(dbName);
    await testDb.open();

    const undatedRes = await createTask(
      {title: 'مهمة بلا تاريخ', type: 'task'},
      testDb,
    );
    expect(undatedRes.ok).toBe(true);
    if (!undatedRes.ok) return;
    expect(undatedRes.data.dueDate).toBeUndefined();

    const examRes = await createTask(
      {title: 'امتحان بلا تاريخ', type: 'exam'},
      testDb,
    );
    expect(examRes.ok).toBe(false);

    const datedRes = await createTask(
      {title: 'مهمة مؤرخة', type: 'homework', dueDate: '2026-12-20'},
      testDb,
    );
    expect(datedRes.ok).toBe(true);
    if (!datedRes.ok) return;

    // مسح تاريخ مهمة مؤرخة عند التعديل
    const clearedRes = await updateTask(
      datedRes.data.id,
      {title: 'مهمة أصبحت بلا تاريخ', type: 'homework', dueDate: ''},
      testDb,
    );
    expect(clearedRes.ok).toBe(true);
    if (!clearedRes.ok) return;
    expect(clearedRes.data.dueDate).toBeUndefined();

    const snapshot = await loadTasksSnapshot(testDb);
    expect(snapshot.tasks).toHaveLength(2);
    expect(snapshot.tasks.every((t) => t.dueDate === undefined)).toBe(true);

    testDb.close();
  });
});
