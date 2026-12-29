import { getAllEntries, getMoods, getSettings, saveEntry, saveMood, saveSettings } from './db';
import { AppSettings, DiaryEntry, Mood } from './types';

interface BackupPayload {
  app: 'petal-days';
  version: number;
  exportedAt: number;
  entries: DiaryEntry[];
  moods: Mood[];
  settings: AppSettings;
}

export async function exportBackup(): Promise<void> {
  const [entries, moods, settings] = await Promise.all([
    getAllEntries(),
    getMoods(),
    getSettings()
  ]);

  const payload: BackupPayload = {
    app: 'petal-days',
    version: 1,
    exportedAt: Date.now(),
    entries,
    moods,
    settings
  };

  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `petal-days-backup-${stamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(file: File): Promise<{ entriesCount: number }> {
  const text = await file.text();
  const payload = JSON.parse(text) as Partial<BackupPayload>;

  if (payload.app !== 'petal-days' || !Array.isArray(payload.entries)) {
    throw new Error('This file does not look like a Petal Days backup.');
  }

  if (Array.isArray(payload.moods)) {
    for (const m of payload.moods) {
      await saveMood(m);
    }
  }

  for (const e of payload.entries) {
    await saveEntry(e);
  }

  if (payload.settings) {
    await saveSettings(payload.settings);
  }

  return { entriesCount: payload.entries.length };
}
