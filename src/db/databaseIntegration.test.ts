import 'fake-indexeddb/auto';
import {afterEach, describe, expect, it} from 'vitest';
import {
  createLesson,
  createSubject,
  createUnit,
  deleteSubjectCascade,
  loadCurriculumSnapshot,
} from './curriculumStore';
import {
  exportDatabaseSnapshot,
  initializeDatabase,
  readCalendarSettingsFromDatabase,
  Rga3Database,
} from './database';

const createdDbs: Rga3Database[] = [];

function createTestDatabase(suffix: string): Rga3Database {
  const testDb = new Rga3Database(`rga3_integration_${suffix}_${Date.now()}`);
  createdDbs.push(testDb);
  return testDb;
}

describe('اختبار التكامل مع قاعدة Dexie حقيقية (fake-indexeddb)', () => {
  afterEach(async () => {
    while (createdDbs.length > 0) {
      const instance = createdDbs.pop();
      if (instance) {
        instance.close();
        await instance.delete();
      }
    }
  });

  it('يفتح قاعدة Dexie حقيقية ويُهيئ appSettings ثم ينفذ exportDatabaseSnapshot() بدقة', async () => {
    const testDb = createTestDatabase('export');

    const initResult = await initializeDatabase(testDb);
    expect(initResult.ok).toBe(true);
    expect(initResult.schemaVersion).toBe(1);
    expect(initResult.tableNames).toHaveLength(9);

    // قراءة الإعدادات المحفوظة فعليًا من appSettings
    const storedSettings = await readCalendarSettingsFromDatabase(testDb);
    expect(storedSettings).toEqual({
      timeZone: 'Africa/Cairo',
      weekStartDay: 6,
    });

    // إضافة سجل مادة ووحدة ودرس ومفتاح Gemini وهمي للتحقق من استبعاده
    const subRes = await createSubject({name: 'الفيزياء'}, testDb);
    expect(subRes.ok).toBe(true);
    if (!subRes.ok) return;

    const unitRes = await createUnit(
      {subjectId: subRes.data.id, title: 'الفصل الأول'},
      testDb,
    );
    expect(unitRes.ok).toBe(true);
    if (!unitRes.ok) return;

    const lessonRes = await createLesson(
      {
        subjectId: subRes.data.id,
        unitId: unitRes.data.id,
        title: 'قانون أوم',
        targetDate: '2026-12-20',
      },
      testDb,
    );
    expect(lessonRes.ok).toBe(true);
    if (!lessonRes.ok) return;
    expect(lessonRes.data.status).toBe('لم يبدأ');

    await testDb.appSettings.put({
      key: 'geminiApiKey',
      value: 'AIzaTestSecretShouldNotExport',
      updatedAt: '2026-12-15T12:00:00Z',
    });

    const snapshot = await exportDatabaseSnapshot(
      new Date('2026-12-15T12:00:00Z'),
      testDb,
    );

    expect(snapshot.schemaVersion).toBe(1);
    expect(snapshot.tableCount).toBe(9);
    expect(snapshot.exportedCairoDate).toBe('2026-12-15');
    expect(snapshot.tables.subjects).toHaveLength(1);
    expect(snapshot.tables.units).toHaveLength(1);
    expect(snapshot.tables.lessons).toHaveLength(1);

    const exportedSettings = snapshot.tables.appSettings as Array<{
      key: string;
      value: unknown;
    }>;
    expect(exportedSettings.map((item) => item.key)).toEqual([
      'timeZone',
      'weekStartDay',
    ]);
  });

  it('ينفذ الحذف المتسلسل داخل Dexie: حذف مادة يحذف وحداتها ودروسها دون المساس بمواد أخرى', async () => {
    const testDb = createTestDatabase('cascade');
    await initializeDatabase(testDb);

    const phys = await createSubject({name: 'الفيزياء'}, testDb);
    const chem = await createSubject({name: 'الكيمياء'}, testDb);
    if (!phys.ok || !chem.ok) throw new Error('فشل إنشاء المواد للاختبار');

    const physUnit = await createUnit(
      {subjectId: phys.data.id, title: 'الكهربية'},
      testDb,
    );
    const chemUnit = await createUnit(
      {subjectId: chem.data.id, title: 'العناصر الانتقالية'},
      testDb,
    );
    if (!physUnit.ok || !chemUnit.ok) throw new Error('فشل إنشاء الوحدات');

    await createLesson(
      {subjectId: phys.data.id, unitId: physUnit.data.id, title: 'المقاومة'},
      testDb,
    );
    await createLesson(
      {subjectId: phys.data.id, title: 'درس عام في الفيزياء'},
      testDb,
    );
    await createLesson(
      {subjectId: chem.data.id, unitId: chemUnit.data.id, title: 'الحديد'},
      testDb,
    );

    const delRes = await deleteSubjectCascade(phys.data.id, testDb);
    expect(delRes.ok).toBe(true);
    if (delRes.ok) {
      expect(delRes.data.unitIdsToDelete).toHaveLength(1);
      expect(delRes.data.lessonIdsToDelete).toHaveLength(2);
    }

    const remaining = await loadCurriculumSnapshot(testDb);
    expect(remaining.subjects.map((s) => s.name)).toEqual(['الكيمياء']);
    expect(remaining.units.map((u) => u.title)).toEqual(['العناصر الانتقالية']);
    expect(remaining.lessons.map((l) => l.title)).toEqual(['الحديد']);
  });
});
