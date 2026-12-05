const DB_NAME = 'pramuka_digital_files_db';
const STORE_NAME = 'files';
const DB_VERSION = 1;

export interface StoredFileBlob {
  key: string;
  dataUrl: string;
  fileName: string;
  mimeType: string;
  size: number;
  savedAt: string;
}

const memoryFallback = new Map<string, StoredFileBlob>();

function openFilesDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveStoredFile(record: StoredFileBlob): Promise<void> {
  memoryFallback.set(record.key, record);
  const db = await openFilesDb();
  if (!db) {
    try {
      if (record.dataUrl.length < 350_000) {
        window.localStorage.setItem(`pd_file_${record.key}`, JSON.stringify(record));
      }
    } catch {
      // Ignore quota errors
    }
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadStoredFile(key: string): Promise<StoredFileBlob | null> {
  if (!key) return null;
  const fromMem = memoryFallback.get(key);
  if (fromMem) return fromMem;

  const db = await openFilesDb();
  if (db) {
    const fromDb = await new Promise<StoredFileBlob | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => {
          db.close();
          resolve((req.result as StoredFileBlob) || null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (fromDb) {
      memoryFallback.set(key, fromDb);
      return fromDb;
    }
  }

  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(`pd_file_${key}`);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredFileBlob;
        memoryFallback.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }
  return null;
}

export async function deleteStoredFile(key: string): Promise<void> {
  if (!key) return;
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(`pd_file_${key}`);
    }
  } catch {
    // Ignore
  }
  const db = await openFilesDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function triggerFileDownload(dataUrl: string, fileName: string): void {
  if (typeof document === 'undefined' || !dataUrl) return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName || 'dokumen-pramuka';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${Math.max(1, bytes || 0)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Format file tidak terbaca.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
