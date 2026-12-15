export type StoragePersistenceStatus =
  | 'granted'
  | 'denied'
  | 'unsupported'
  | 'error';

export interface StoragePersistenceReport {
  status: StoragePersistenceStatus;
  persisted: boolean;
  message: string;
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function requestStoragePersistence(): Promise<StoragePersistenceReport> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return {
      status: 'unsupported',
      persisted: false,
      message:
        'المتصفح الحالي لا يدعم واجهة التخزين الدائم (Storage API). يُنصح بأخذ نسخة احتياطية JSON بانتظام.',
      usageBytes: null,
      quotaBytes: null,
    };
  }

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;

  try {
    if (typeof navigator.storage.estimate === 'function') {
      const estimate = await navigator.storage.estimate();
      usageBytes = typeof estimate.usage === 'number' ? estimate.usage : null;
      quotaBytes = typeof estimate.quota === 'number' ? estimate.quota : null;
    }

    let alreadyPersisted = false;
    if (typeof navigator.storage.persisted === 'function') {
      alreadyPersisted = await navigator.storage.persisted();
    }

    if (alreadyPersisted) {
      return {
        status: 'granted',
        persisted: true,
        message: 'التخزين الدائم مُفعّل؛ لن يحذف المتصفح بيانات التطبيق تلقائيًا في الظروف المعتادة.',
        usageBytes,
        quotaBytes,
      };
    }

    if (typeof navigator.storage.persist !== 'function') {
      return {
        status: 'unsupported',
        persisted: false,
        message:
          'لا يدعم هذا المتصفح طلب التخزين الدائم (navigator.storage.persist). احتفظ بنسخة احتياطية JSON دوريًا.',
        usageBytes,
        quotaBytes,
      };
    }

    const granted = await navigator.storage.persist();
    if (granted) {
      return {
        status: 'granted',
        persisted: true,
        message: 'وافق المتصفح على منح التخزين الدائم لحماية بياناتك المحلية.',
        usageBytes,
        quotaBytes,
      };
    }

    return {
      status: 'denied',
      persisted: false,
      message:
        'لم يمنح المتصفح إذن التخزين الدائم؛ قد تُحذف بيانات IndexedDB عند امتلاء مساحة الجهاز. يُنصح بتصدير نسخة احتياطية JSON دوريًا.',
      usageBytes,
      quotaBytes,
    };
  } catch {
    return {
      status: 'error',
      persisted: false,
      message:
        'تعذّر التحقق من حالة التخزين الدائم في المتصفح. لا تقلق، يمكنك المتابعة مع الحرص على النسخ الاحتياطي JSON.',
      usageBytes,
      quotaBytes,
    };
  }
}

export function formatStorageBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) {
    return 'غير متاح';
  }
  if (bytes < 1024) {
    return `${bytes} بايت`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} كيلوبايت`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb.toFixed(1)} ميجابايت`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} جيجابايت`;
}
