import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  formatStorageBytes,
  requestStoragePersistence,
} from './storagePersistence';

describe('طلب التخزين الدائم (navigator.storage.persist)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('يرجع granted عند موافقة المتصفح على persist()', async () => {
    const estimate = vi.fn().mockResolvedValue({
      usage: 2048,
      quota: 1024 * 1024 * 100,
    });
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(true);

    vi.stubGlobal('navigator', {
      storage: {estimate, persisted, persist},
    });

    const report = await requestStoragePersistence();

    expect(estimate).toHaveBeenCalledTimes(1);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('granted');
    expect(report.persisted).toBe(true);
    expect(report.usageBytes).toBe(2048);
    expect(report.quotaBytes).toBe(1024 * 1024 * 100);
  });

  it('يرجع denied عند رفض المتصفح لـ persist()', async () => {
    const estimate = vi.fn().mockResolvedValue({usage: 512, quota: 4096});
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(false);

    vi.stubGlobal('navigator', {
      storage: {estimate, persisted, persist},
    });

    const report = await requestStoragePersistence();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('denied');
    expect(report.persisted).toBe(false);
    expect(report.usageBytes).toBe(512);
    expect(report.quotaBytes).toBe(4096);
  });

  it('يرجع unsupported عند غياب navigator.storage أو غياب persist()', async () => {
    vi.stubGlobal('navigator', {});
    const noStorageReport = await requestStoragePersistence();
    expect(noStorageReport.status).toBe('unsupported');
    expect(noStorageReport.persisted).toBe(false);

    vi.stubGlobal('navigator', {
      storage: {
        estimate: vi.fn().mockResolvedValue({usage: 100, quota: 1000}),
        persisted: vi.fn().mockResolvedValue(false),
      },
    });
    const noPersistFnReport = await requestStoragePersistence();
    expect(noPersistFnReport.status).toBe('unsupported');
    expect(noPersistFnReport.persisted).toBe(false);
    expect(noPersistFnReport.usageBytes).toBe(100);
  });

  it('يواصل طلب persist() وينجح حتى إذا فشل navigator.storage.estimate()', async () => {
    const estimate = vi.fn().mockRejectedValue(new Error('estimate failed'));
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(true);

    vi.stubGlobal('navigator', {
      storage: {estimate, persisted, persist},
    });

    const report = await requestStoragePersistence();

    expect(estimate).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('granted');
    expect(report.persisted).toBe(true);
    expect(report.usageBytes).toBeNull();
    expect(report.quotaBytes).toBeNull();
  });

  it('يرجع error مع الحفاظ على تقدير المساحة إذا فشل persist()', async () => {
    const estimate = vi.fn().mockResolvedValue({usage: 1024, quota: 8192});
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockRejectedValue(new Error('persist error'));

    vi.stubGlobal('navigator', {
      storage: {estimate, persisted, persist},
    });

    const report = await requestStoragePersistence();

    expect(persist).toHaveBeenCalledTimes(1);
    expect(report.status).toBe('error');
    expect(report.persisted).toBe(false);
    expect(report.usageBytes).toBe(1024);
    expect(report.quotaBytes).toBe(8192);
  });

  it('يرجع granted مباشرة إذا كانت persisted() true دون استدعاء persist()', async () => {
    const persisted = vi.fn().mockResolvedValue(true);
    const persist = vi.fn();

    vi.stubGlobal('navigator', {
      storage: {persisted, persist},
    });

    const report = await requestStoragePersistence();

    expect(persisted).toHaveBeenCalledTimes(1);
    expect(persist).not.toHaveBeenCalled();
    expect(report.status).toBe('granted');
    expect(report.persisted).toBe(true);
  });

  it('ينسّق أحجام التخزين بالعربية ويعالج null', () => {
    expect(formatStorageBytes(null)).toBe('غير متاح');
    expect(formatStorageBytes(500)).toBe('500 بايت');
    expect(formatStorageBytes(2048)).toBe('2.0 كيلوبايت');
  });
});
