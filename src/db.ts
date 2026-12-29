import { AppSettings, DiaryEntry, Mood, STARTER_MOODS } from './types';

const DB_NAME = 'petal_days_db';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('entries')) {
        db.createObjectStore('entries', { keyPath: 'date' });
      }
      if (!db.objectStoreNames.contains('moods')) {
        db.createObjectStore('moods', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllEntries(): Promise<DiaryEntry[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('entries', 'readonly');
    const req = tx.objectStore('entries').getAll();
    req.onsuccess = () => resolve(req.result as DiaryEntry[]);
    req.onerror = () => reject(req.error);
  });
}

export async function getEntry(date: string): Promise<DiaryEntry | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('entries', 'readonly');
    const req = tx.objectStore('entries').get(date);
    req.onsuccess = () => resolve(req.result as DiaryEntry | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function saveEntry(entry: DiaryEntry): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('entries', 'readwrite');
    tx.objectStore('entries').put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteEntry(date: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('entries', 'readwrite');
    tx.objectStore('entries').delete(date);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMoods(): Promise<Mood[]> {
  const db = await openDB();
  const stored = await new Promise<Mood[]>((resolve, reject) => {
    const tx = db.transaction('moods', 'readonly');
    const req = tx.objectStore('moods').getAll();
    req.onsuccess = () => resolve(req.result as Mood[]);
    req.onerror = () => reject(req.error);
  });

  if (stored.length === 0) {
    const tx = db.transaction('moods', 'readwrite');
    const store = tx.objectStore('moods');
    STARTER_MOODS.forEach((m) => store.put(m));
    return STARTER_MOODS;
  }
  return stored;
}

export async function saveMood(mood: Mood): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('moods', 'readwrite');
    tx.objectStore('moods').put(mood);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openDB();
  const res = await new Promise<{ key: string; value: AppSettings } | undefined>(
    (resolve, reject) => {
      const tx = db.transaction('settings', 'readonly');
      const req = tx.objectStore('settings').get('app');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }
  );
  return res?.value ?? { reminderEnabled: false, reminderTime: '20:00' };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put({ key: 'app', value: settings });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Compress any image data URL to a lightweight JPEG for smooth low-end performance */
export function compressImage(dataUrl: string, maxSide = 1080, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxSide || height > maxSide) {
        if (width >= height) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}
