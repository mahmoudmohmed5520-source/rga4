import {describe, expect, it} from 'vitest';
import {
  APP_OFFICIAL_NAME,
  APP_SETTING_KEYS,
  collectDatabaseSnapshot,
  db,
  DEFAULT_APP_SETTINGS,
  ensureDefaultAppSettingsInStore,
  SCHEMA_VERSION,
  type AppSettingRecord,
  type AppSettingsStoreLike,
  type ExportableDatabaseLike,
} from './database';

describe('بنية قاعدة البيانات ودالة التصدير التلقائي عبر db.tables', () => {
  it('تعرّف قاعدة بيانات Dexie بإصدار المخطط الأول وكل جداول المرحلة الأولى المتوقعة', () => {
    const tableNames = db.tables.map((table) => table.name);

    expect(db.verno).toBe(SCHEMA_VERSION);
    expect(tableNames).toEqual([
      'studentProfile',
      'subjects',
      'units',
      'lessons',
      'recurringClasses',
      'classExceptions',
      'tasks',
      'performanceLogs',
      'appSettings',
    ]);
  });

  it('تمر دالة التصدير تلقائيًا على db.tables وتشمل أي جدول مستقبلي يُضاف دون تعديل الدالة', async () => {
    const fakeFutureDb: ExportableDatabaseLike = {
      verno: 2,
      tables: [
        {
          name: 'subjects',
          toArray: async () => [
            {id: 'sub-1', name: 'الفيزياء', createdAt: '2026-12-15T00:00:00Z'},
          ],
        },
        {
          name: 'tasks',
          toArray: async () => [
            {
              id: 'task-1',
              title: 'حل مسائل الفصل الأول',
              type: 'homework',
              dueDate: '2026-12-16',
              status: 'pending',
            },
          ],
        },
        {
          // جدول مستقبلي من المرحلة الثانية لم يُذكر في قائمة ثابتة
          name: 'flashcards',
          toArray: async () => [
            {id: 'card-1', front: 'قانون أوم', back: 'V = I × R'},
          ],
        },
      ],
    };

    const snapshot = await collectDatabaseSnapshot(
      fakeFutureDb,
      new Date('2026-12-15T22:30:00.000Z'),
    );

    expect(snapshot.app).toBe(APP_OFFICIAL_NAME);
    expect(snapshot.schemaVersion).toBe(2);
    // 22:30 UTC توافق 00:30 في اليوم التالي بتوقيت القاهرة (2026-12-16)
    expect(snapshot.exportedCairoDate).toBe('2026-12-16');
    expect(snapshot.tableCount).toBe(3);
    expect(snapshot.totalRecords).toBe(3);
    expect(Object.keys(snapshot.tables)).toEqual([
      'subjects',
      'tasks',
      'flashcards',
    ]);
    expect(snapshot.tables.flashcards).toEqual([
      {id: 'card-1', front: 'قانون أوم', back: 'V = I × R'},
    ]);
  });

  it('تستبعد مفتاح geminiApiKey من جدول appSettings عند التصدير لحماية الخصوصية', async () => {
    const dbWithSettings: ExportableDatabaseLike = {
      verno: 1,
      tables: [
        {
          name: 'appSettings',
          toArray: async () => [
            {key: 'theme', value: 'dark', updatedAt: '2026-12-15T00:00:00Z'},
            {
              key: 'geminiApiKey',
              value: 'secret-should-never-be-exported',
              updatedAt: '2026-12-15T00:00:00Z',
            },
          ],
        },
      ],
    };

    const snapshot = await collectDatabaseSnapshot(dbWithSettings);

    expect(snapshot.totalRecords).toBe(1);
    expect(snapshot.tables.appSettings).toEqual([
      {key: 'theme', value: 'dark', updatedAt: '2026-12-15T00:00:00Z'},
    ]);
  });

  it('يُهيئ حقول timeZone وweekStartDay وtheme في appSettings بالقيم الافتراضية دون الكتابة فوق قيم المستخدم', async () => {
    const memoryMap = new Map<string, AppSettingRecord>();
    const store: AppSettingsStoreLike = {
      get: async (key) => memoryMap.get(key),
      put: async (item) => {
        memoryMap.set(item.key, item);
        return item.key;
      },
    };

    const firstRun = await ensureDefaultAppSettingsInStore(
      store,
      new Date('2026-12-15T10:00:00.000Z'),
    );
    expect(firstRun.addedKeys).toEqual([
      APP_SETTING_KEYS.timeZone,
      APP_SETTING_KEYS.weekStartDay,
      APP_SETTING_KEYS.theme,
    ]);
    expect(memoryMap.get(APP_SETTING_KEYS.timeZone)?.value).toBe(
      DEFAULT_APP_SETTINGS.timeZone,
    );
    expect(memoryMap.get(APP_SETTING_KEYS.weekStartDay)?.value).toBe(
      DEFAULT_APP_SETTINGS.weekStartDay,
    );
    expect(memoryMap.get(APP_SETTING_KEYS.theme)?.value).toBe(
      DEFAULT_APP_SETTINGS.theme,
    );

    // محاكاة تغيير المستخدم للإعدادات لاحقًا ثم إعادة التشغيل
    await store.put({
      key: APP_SETTING_KEYS.timeZone,
      value: 'Asia/Riyadh',
      updatedAt: '2026-12-15T11:00:00.000Z',
    });
    await store.put({
      key: APP_SETTING_KEYS.weekStartDay,
      value: 0,
      updatedAt: '2026-12-15T11:00:00.000Z',
    });
    await store.put({
      key: APP_SETTING_KEYS.theme,
      value: 'light',
      updatedAt: '2026-12-15T11:00:00.000Z',
    });

    const secondRun = await ensureDefaultAppSettingsInStore(
      store,
      new Date('2026-12-15T12:00:00.000Z'),
    );
    expect(secondRun.addedKeys).toEqual([]);
    expect(memoryMap.get(APP_SETTING_KEYS.timeZone)?.value).toBe('Asia/Riyadh');
    expect(memoryMap.get(APP_SETTING_KEYS.weekStartDay)?.value).toBe(0);
    expect(memoryMap.get(APP_SETTING_KEYS.theme)?.value).toBe('light');
  });
});
