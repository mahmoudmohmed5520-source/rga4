import {AR_STRINGS} from '@/src/i18n/ar';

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
      message: AR_STRINGS.storage.unsupportedBrowser,
      usageBytes: null,
      quotaBytes: null,
    };
  }

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;

  // فصل تقدير المساحة في كتلة مستقلة حتى لا يمنع فشله طلب التخزين الدائم
  try {
    if (typeof navigator.storage.estimate === 'function') {
      const estimate = await navigator.storage.estimate();
      usageBytes = typeof estimate.usage === 'number' ? estimate.usage : null;
      quotaBytes = typeof estimate.quota === 'number' ? estimate.quota : null;
    }
  } catch {
    usageBytes = null;
    quotaBytes = null;
  }

  try {
    let alreadyPersisted = false;
    if (typeof navigator.storage.persisted === 'function') {
      alreadyPersisted = await navigator.storage.persisted();
    }

    if (alreadyPersisted) {
      return {
        status: 'granted',
        persisted: true,
        message: AR_STRINGS.storage.alreadyPersisted,
        usageBytes,
        quotaBytes,
      };
    }

    if (typeof navigator.storage.persist !== 'function') {
      return {
        status: 'unsupported',
        persisted: false,
        message: AR_STRINGS.storage.persistApiUnsupported,
        usageBytes,
        quotaBytes,
      };
    }

    const granted = await navigator.storage.persist();
    if (granted) {
      return {
        status: 'granted',
        persisted: true,
        message: AR_STRINGS.storage.granted,
        usageBytes,
        quotaBytes,
      };
    }

    return {
      status: 'denied',
      persisted: false,
      message: AR_STRINGS.storage.denied,
      usageBytes,
      quotaBytes,
    };
  } catch {
    return {
      status: 'error',
      persisted: false,
      message: AR_STRINGS.storage.checkError,
      usageBytes,
      quotaBytes,
    };
  }
}

export function formatStorageBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) {
    return AR_STRINGS.storage.bytesUnavailable;
  }
  if (bytes < 1024) {
    return AR_STRINGS.storage.formatBytes(bytes, 'بايت');
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return AR_STRINGS.storage.formatBytes(kb.toFixed(1), 'كيلوبايت');
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return AR_STRINGS.storage.formatBytes(mb.toFixed(1), 'ميجابايت');
  }
  const gb = mb / 1024;
  return AR_STRINGS.storage.formatBytes(gb.toFixed(2), 'جيجابايت');
}
