import 'fake-indexeddb/auto';
import {afterEach, describe, expect, it} from 'vitest';
import {
  createLesson,
  createSubject,
  createUnit,
  deleteLesson,
  deleteSubjectCascade,
  deleteUnitCascade,
  loadCurriculumSnapshot,
  saveStudentProfile,
  updateLesson,
  updateLessonStatus,
  updateSubject,
  updateUnit,
} from './curriculumStore';
import {
  exportDatabaseSnapshot,
  initializeDatabase,
  readCalendarSettingsFromDatabase,
  readThemeSettingFromDatabase,
  Rga3Database,
  saveThemeSettingInDatabase,
  SCHEMA_VERSION,
} from './database';
import {
  createRecurringClass,
  deleteClassException,
  deleteRecurringClassCascade,
  loadWeeklyScheduleSnapshot,
  upsertClassException,
} from './weeklyScheduleStore';
import {generateWeekSchedule} from '@/src/domain/weeklySchedule';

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
    expect(initResult.schemaVersion).toBe(SCHEMA_VERSION);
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
      value: 'dummy-test-gemini-key-should-not-export',
      updatedAt: '2026-12-15T12:00:00Z',
    });

    const snapshot = await exportDatabaseSnapshot(
      new Date('2026-12-15T12:00:00Z'),
      testDb,
    );

    expect(snapshot.schemaVersion).toBe(SCHEMA_VERSION);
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
      'theme',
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

  it('يغطي في Dexie حفظ الملف الدراسي وتعديل المادة والوحدة والدرس وتغيير الحالة وحذف وحدة أو درس منفرد', async () => {
    const testDb = createTestDatabase('task5_crud');
    await initializeDatabase(testDb);

    // 1. حفظ الملف الدراسي
    const profileRes = await saveStudentProfile(
      {
        stage: 'المرحلة الثانوية',
        grade: 'الصف الثالث الثانوي',
        educationSystem: 'عام',
        dailyTargetMinutes: 180,
        weeklyGoalHours: 21,
      },
      testDb,
    );
    expect(profileRes.ok).toBe(true);

    // 2. إنشاء وتعديل مادة
    const subRes = await createSubject(
      {name: 'الرياضيات', difficulty: 'medium'},
      testDb,
    );
    expect(subRes.ok).toBe(true);
    if (!subRes.ok) return;

    const updatedSubRes = await updateSubject(
      subRes.data.id,
      {name: 'الرياضيات البحتة', difficulty: 'hard', notes: 'شعبة علمي رياضة'},
      testDb,
    );
    expect(updatedSubRes.ok).toBe(true);
    if (updatedSubRes.ok) {
      expect(updatedSubRes.data.name).toBe('الرياضيات البحتة');
      expect(updatedSubRes.data.difficulty).toBe('hard');
    }

    // 3. إنشاء وحدتين وتعديل الأولى
    const unit1Res = await createUnit(
      {subjectId: subRes.data.id, title: 'التفاضل', order: 1},
      testDb,
    );
    const unit2Res = await createUnit(
      {subjectId: subRes.data.id, title: 'التكامل', order: 2},
      testDb,
    );
    expect(unit1Res.ok && unit2Res.ok).toBe(true);
    if (!unit1Res.ok || !unit2Res.ok) return;

    const updatedUnitRes = await updateUnit(
      unit1Res.data.id,
      {subjectId: subRes.data.id, title: 'التفاضل والنهايات', order: 1},
      testDb,
    );
    expect(updatedUnitRes.ok).toBe(true);
    if (updatedUnitRes.ok) {
      expect(updatedUnitRes.data.title).toBe('التفاضل والنهايات');
    }

    // 4. إنشاء دروس في الوحدتين + درس بدون وحدة، ثم تعديل درس وتغيير حالة درس
    const les1Res = await createLesson(
      {subjectId: subRes.data.id, unitId: unit1Res.data.id, title: 'الاشتقاق'},
      testDb,
    );
    const les2Res = await createLesson(
      {subjectId: subRes.data.id, unitId: unit2Res.data.id, title: 'التكامل المحدود'},
      testDb,
    );
    const les3Res = await createLesson(
      {subjectId: subRes.data.id, unitId: unit2Res.data.id, title: 'تطبيقات التكامل'},
      testDb,
    );
    const lesGeneralRes = await createLesson(
      {subjectId: subRes.data.id, title: 'مراجعة عامة'},
      testDb,
    );
    expect(
      les1Res.ok && les2Res.ok && les3Res.ok && lesGeneralRes.ok,
    ).toBe(true);
    if (!les1Res.ok || !les2Res.ok || !les3Res.ok || !lesGeneralRes.ok) {
      return;
    }

    const updatedLessonRes = await updateLesson(
      les1Res.data.id,
      {
        subjectId: subRes.data.id,
        unitId: unit1Res.data.id,
        title: 'الاشتقاق الضمني',
        status: 'تمت مشاهدة المحاضرة',
        targetDate: '2026-12-22',
        targetTime: '17:30',
        estimatedMinutes: 45,
      },
      testDb,
    );
    expect(updatedLessonRes.ok).toBe(true);
    if (updatedLessonRes.ok) {
      expect(updatedLessonRes.data.title).toBe('الاشتقاق الضمني');
      expect(updatedLessonRes.data.targetDate).toBe('2026-12-22');
      expect(updatedLessonRes.data.targetTime).toBe('17:30');
    }

    const statusRes = await updateLessonStatus(
      les2Res.data.id,
      'مكتمل ومتقن',
      testDb,
    );
    expect(statusRes.ok).toBe(true);
    if (statusRes.ok) {
      expect(statusRes.data.status).toBe('مكتمل ومتقن');
    }

    // 5. حذف وحدة واحدة (unit1) -> يحذف دروسها فقط (les1) دون دروس unit2 أو الدرس العام
    const delUnitRes = await deleteUnitCascade(unit1Res.data.id, testDb);
    expect(delUnitRes.ok).toBe(true);
    if (delUnitRes.ok) {
      expect(delUnitRes.data.lessonIdsToDelete).toEqual([les1Res.data.id]);
    }

    let snapshot = await loadCurriculumSnapshot(testDb);
    expect(snapshot.units.map((u) => u.title)).toEqual(['التكامل']);
    expect(snapshot.lessons.map((l) => l.title).sort()).toEqual(
      ['التكامل المحدود', 'تطبيقات التكامل', 'مراجعة عامة'].sort(),
    );

    // 6. حذف درس منفرد (les3) -> يبقي الوحدة الثانية وبقية الدروس
    const delLessonRes = await deleteLesson(les3Res.data.id, testDb);
    expect(delLessonRes.ok).toBe(true);

    snapshot = await loadCurriculumSnapshot(testDb);
    expect(snapshot.profile?.grade).toBe('الصف الثالث الثانوي');
    expect(snapshot.profile?.dailyTargetMinutes).toBe(180);
    expect(snapshot.subjects).toHaveLength(1);
    expect(snapshot.units).toHaveLength(1);
    expect(snapshot.lessons.map((l) => l.title).sort()).toEqual(
      ['التكامل المحدود', 'مراجعة عامة'].sort(),
    );
    const mastered = snapshot.lessons.find((l) => l.id === les2Res.data.id);
    expect(mastered?.status).toBe('مكتمل ومتقن');
  });

  it('يحفظ جدول الدروس الأسبوعي المتكرر والاستثناءات في Dexie ويقرأ إعدادات التقويم من القاعدة', async () => {
    const testDb = createTestDatabase('weekly_schedule');
    await initializeDatabase(testDb);

    // تغيير بداية الأسبوع في appSettings إلى الأحد (0) للتأكد من القراءة الفعلية من القاعدة
    await testDb.appSettings.put({
      key: 'weekStartDay',
      value: 0,
      updatedAt: '2026-12-15T12:00:00Z',
    });

    const subRes = await createSubject({name: 'الكيمياء'}, testDb);
    expect(subRes.ok).toBe(true);
    if (!subRes.ok) return;

    const recRes = await createRecurringClass(
      {
        subjectId: subRes.data.id,
        lessonTitle: 'كيمياء عضوية',
        daysOfWeek: [0, 2], // الأحد والثلاثاء
        time: '15:00',
      },
      testDb,
    );
    expect(recRes.ok).toBe(true);
    if (!recRes.ok) return;

    const cancelRes = await upsertClassException(
      {
        type: 'cancelled',
        recurringClassId: recRes.data.id,
        originalDate: '2026-12-13',
      },
      testDb,
    );
    expect(cancelRes.ok).toBe(true);

    const addedRes = await upsertClassException(
      {
        type: 'added',
        originalDate: '2026-12-17',
        subjectId: subRes.data.id,
        lessonTitle: 'مراجعة معملية',
      },
      testDb,
    );
    expect(addedRes.ok).toBe(true);

    const loaded = await loadWeeklyScheduleSnapshot(testDb);
    expect(loaded.timeZone).toBe('Africa/Cairo');
    expect(loaded.weekStartDay).toBe(0);

    const schedule = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(schedule.weekRange.start).toBe('2026-12-13');
    expect(schedule.days[0].occurrences).toHaveLength(0);
    expect(schedule.days[0].cancelledOccurrences).toHaveLength(1);
    expect(schedule.days[2].occurrences).toHaveLength(1);
    expect(schedule.days[4].occurrences[0].lessonTitle).toBe('مراجعة معملية');

    const delRec = await deleteRecurringClassCascade(recRes.data.id, testDb);
    expect(delRec.ok).toBe(true);
    if (delRec.ok) {
      expect(delRec.data.deletedExceptions).toBe(1);
    }
  });

  it('يغطي في Dexie تعديل موعد واحد، نقله لتاريخ آخر، استعادة موعد ملغى، وحذف درس استثنائي مضاف', async () => {
    const testDb = createTestDatabase('weekly_exceptions_crud');
    await initializeDatabase(testDb);

    const subRes = await createSubject({name: 'الأحياء'}, testDb);
    expect(subRes.ok).toBe(true);
    if (!subRes.ok) return;

    const recRes = await createRecurringClass(
      {
        subjectId: subRes.data.id,
        lessonTitle: 'الدعامة والحركة',
        daysOfWeek: [0, 2], // الأحد والثلاثاء
        time: '16:00',
      },
      testDb,
    );
    expect(recRes.ok).toBe(true);
    if (!recRes.ok) return;

    // 1. حفظ تعديل موعد واحد (الأحد 2026-12-13) في نفس اليوم دون تغيير الأسبوع القادم
    const modSameDay = await upsertClassException(
      {
        type: 'modified',
        recurringClassId: recRes.data.id,
        originalDate: '2026-12-13',
        lessonTitle: 'مراجعة الدعامة في النبات',
        time: '17:30',
        notes: 'إحضار كراسة الرسم',
      },
      testDb,
    );
    expect(modSameDay.ok).toBe(true);

    // 2. نقل موعد (الثلاثاء 2026-12-15) إلى تاريخ آخر (الأربعاء 2026-12-16)
    const moveRes = await upsertClassException(
      {
        type: 'modified',
        recurringClassId: recRes.data.id,
        originalDate: '2026-12-15',
        overrideDate: '2026-12-16',
        time: '19:00',
      },
      testDb,
    );
    expect(moveRes.ok).toBe(true);

    let loaded = await loadWeeklyScheduleSnapshot(testDb);
    let thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });

    expect(
      thisWeek.days.find((d) => d.date === '2026-12-13')?.occurrences[0],
    ).toMatchObject({
      source: 'modified',
      lessonTitle: 'مراجعة الدعامة في النبات',
      time: '17:30',
      notes: 'إحضار كراسة الرسم',
      date: '2026-12-13',
    });
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-15')?.occurrences,
    ).toHaveLength(0);
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-16')?.occurrences[0],
    ).toMatchObject({
      source: 'modified',
      originalDate: '2026-12-15',
      date: '2026-12-16',
      time: '19:00',
    });

    // الأسبوع القادم (2026-12-20 و2026-12-22) لم يتأثر
    const nextWeek = generateWeekSchedule({
      anchorDate: '2026-12-22',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(
      nextWeek.days.find((d) => d.date === '2026-12-20')?.occurrences[0],
    ).toMatchObject({
      source: 'recurring',
      lessonTitle: 'الدعامة والحركة',
      time: '16:00',
    });
    expect(
      nextWeek.days.find((d) => d.date === '2026-12-22')?.occurrences[0],
    ).toMatchObject({
      source: 'recurring',
      time: '16:00',
    });

    // 3. إلغاء موعد (الأحد 2026-12-13) ثم استعادته بحذف الاستثناء
    const cancelRes = await upsertClassException(
      {
        type: 'cancelled',
        recurringClassId: recRes.data.id,
        originalDate: '2026-12-13',
      },
      testDb,
    );
    expect(cancelRes.ok).toBe(true);
    if (!cancelRes.ok) return;

    loaded = await loadWeeklyScheduleSnapshot(testDb);
    thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-13')?.occurrences,
    ).toHaveLength(0);
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-13')?.cancelledOccurrences,
    ).toHaveLength(1);

    const restoreRes = await deleteClassException(cancelRes.data.id, testDb);
    expect(restoreRes.ok).toBe(true);

    loaded = await loadWeeklyScheduleSnapshot(testDb);
    thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-13')?.cancelledOccurrences,
    ).toHaveLength(0);
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-13')?.occurrences[0],
    ).toMatchObject({
      source: 'recurring',
      lessonTitle: 'الدعامة والحركة',
      time: '16:00',
    });

    // 4. إضافة درس استثنائي منفرد ('added') ثم حذفه دون المساس بالدرس المتكرر
    const addedRes = await upsertClassException(
      {
        type: 'added',
        originalDate: '2026-12-18',
        subjectId: subRes.data.id,
        lessonTitle: 'حصة حل مسائل إضافية',
        time: '14:00',
      },
      testDb,
    );
    expect(addedRes.ok).toBe(true);
    if (!addedRes.ok) return;

    loaded = await loadWeeklyScheduleSnapshot(testDb);
    thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-18')?.occurrences,
    ).toHaveLength(1);

    const deleteAddedRes = await deleteClassException(addedRes.data.id, testDb);
    expect(deleteAddedRes.ok).toBe(true);

    loaded = await loadWeeklyScheduleSnapshot(testDb);
    expect(loaded.recurringClasses).toHaveLength(1);
    thisWeek = generateWeekSchedule({
      anchorDate: '2026-12-15',
      recurringClasses: loaded.recurringClasses,
      exceptions: loaded.exceptions,
      weekStartDay: loaded.weekStartDay,
      timeZone: loaded.timeZone,
    });
    expect(
      thisWeek.days.find((d) => d.date === '2026-12-18')?.occurrences,
    ).toHaveLength(0);
  });

  it('يحفظ اختيار المظهر (غامق / فاتح) في appSettings داخل Dexie ويبقى بعد إعادة الفتح', async () => {
    const dbName = `rga3_integration_theme_${Date.now()}`;
    const testDb = new Rga3Database(dbName);
    createdDbs.push(testDb);

    await initializeDatabase(testDb);
    expect(await readThemeSettingFromDatabase(testDb)).toBe('dark');

    await saveThemeSettingInDatabase('light', testDb);
    expect(await readThemeSettingFromDatabase(testDb)).toBe('light');

    // محاكاة إعادة تحميل الصفحة (F5) بإعادة تهيئة نفس القاعدة
    testDb.close();
    const reopenedDb = new Rga3Database(dbName);
    createdDbs.push(reopenedDb);

    await initializeDatabase(reopenedDb);
    expect(await readThemeSettingFromDatabase(reopenedDb)).toBe('light');

    await saveThemeSettingInDatabase('dark', reopenedDb);
    expect(await readThemeSettingFromDatabase(reopenedDb)).toBe('dark');
  });
});
