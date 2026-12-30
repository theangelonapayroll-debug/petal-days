import React, { useEffect, useRef, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getAllEntries, getSettings, saveEntry, saveMood, saveSettings } from '../db';
import { AppSettings, DiaryEntry, FlowerType, Mood } from '../types';
import { Flower } from './Flower';
import { hashPin } from '../App';

const FLOWER_OPTIONS: FlowerType[] = [
  'cosmos',
  'bellflower',
  'lily',
  'rose',
  'tulip',
  'poppy',
  'daisy',
  'sunflower',
  'lavender',
  'peony',
  'bluebell',
  'camellia'
];

const COLOR_OPTIONS = [
  '#F4C44E', // soft yellow
  '#6DA8DC', // sky blue
  '#F28E5B', // peach orange
  '#E88CA5', // blush rose
  '#A588C9', // lilac
  '#E05A4F'  // poppy red
];

const APP_THEMES = [
  { id: 'blush', name: 'Blush Cream', bg: '#FBE3E4', card: '#FFFAF5', accent: '#4A3B30' },
  { id: 'sage', name: 'Sage Garden', bg: '#E7EFE6', card: '#FAFBF8', accent: '#364538' },
  { id: 'terracotta', name: 'Terracotta', bg: '#F6E5DA', card: '#FFF9F4', accent: '#54382A' },
  { id: 'lavender', name: 'Lavender', bg: '#EDE8F5', card: '#FCF9FF', accent: '#413652' }
];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

interface SettingsScreenProps {
  moods: Mood[];
  onMoodsChanged: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  moods,
  onMoodsChanged
}) => {
  const [settings, setSettings] = useState<AppSettings>({
    reminderEnabled: false,
    reminderTime: '20:00'
  });
  const [notice, setNotice] = useState('');
  const [themeId, setThemeId] = useState(
    () => localStorage.getItem('petal-days-theme') || 'blush'
  );
  const [hasPin, setHasPin] = useState(
    () => Boolean(localStorage.getItem('petal-days-pin-hash'))
  );
  const [newPin, setNewPin] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Mood form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [flower, setFlower] = useState<FlowerType>('cosmos');
  const [color, setColor] = useState(COLOR_OPTIONS[0]);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  useEffect(() => {
    const theme = APP_THEMES.find((t) => t.id === themeId) ?? APP_THEMES[0];
    document.documentElement.style.setProperty('--bg', theme.bg);
    document.documentElement.style.setProperty('--card', theme.card);
    document.documentElement.style.setProperty('--accent', theme.accent);
    document.body.style.backgroundColor = theme.bg;
    localStorage.setItem('petal-days-theme', theme.id);
  }, [themeId]);

  const [selectedHour = '20', selectedMinute = '00'] = settings.reminderTime.split(':');

  const scheduleReminder = async (next: AppSettings) => {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: 1001 }] });
      if (!next.reminderEnabled) return;

      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') {
        setNotice('Notification permission was not granted.');
        return;
      }

      const [hour, minute] = next.reminderTime.split(':').map(Number);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 1001,
            title: 'Petal Days',
            body: 'Today is waiting for a photo and a flower.',
            schedule: {
              on: { hour, minute },
              repeats: true,
              allowWhileIdle: true
            }
          }
        ]
      });
      setNotice(`Daily reminder set for ${next.reminderTime}.`);
    } catch {
      setNotice('Reminder saved (will run on Android app).');
    }
  };

  const handleToggleReminder = async (enabled: boolean) => {
    const next = { ...settings, reminderEnabled: enabled };
    setSettings(next);
    await saveSettings(next);
    await scheduleReminder(next);
  };

  const handleTimeChange = async (time: string) => {
    const next = { ...settings, reminderTime: time };
    setSettings(next);
    await saveSettings(next);
    if (next.reminderEnabled) {
      await scheduleReminder(next);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setFlower('cosmos');
    setColor(COLOR_OPTIONS[0]);
  };

  const startEdit = (mood: Mood) => {
    setEditingId(mood.id);
    setName(mood.name);
    setFlower(mood.flower);
    setColor(mood.color);
    setNotice('');
  };

  const handleSaveMood = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNotice('Give your mood a name first.');
      return;
    }
    const existing = moods.find((m) => m.id === editingId);
    const mood: Mood = {
      id: existing ? existing.id : `custom-${Date.now()}`,
      name: trimmed.toLowerCase(),
      flower,
      color,
      hidden: false,
      isDefault: existing?.isDefault ?? false
    };
    await saveMood(mood);
    resetForm();
    setNotice(existing ? 'Mood updated across your garden.' : 'New mood added.');
    onMoodsChanged();
  };

  const handleToggleHide = async (mood: Mood) => {
    await saveMood({ ...mood, hidden: !mood.hidden });
    onMoodsChanged();
  };

  const buildBackupJson = async () => {
    const entries = await getAllEntries();
    const backup = {
      app: 'Petal Days',
      version: 1,
      exportedAt: new Date().toISOString(),
      themeId,
      settings,
      moods,
      entries
    };
    return { json: JSON.stringify(backup), count: entries.length };
  };

  const handleExportBackup = async () => {
    try {
      const { json, count } = await buildBackupJson();
      const dateStr = new Date().toISOString().slice(0, 10);
      const fileName = `petal-days-backup-${dateStr}.json`;
      const blob = new Blob([json], { type: 'application/json' });
      const file = new File([blob], fileName, { type: 'application/json' });

      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: 'Petal Days Backup'
          });
          setNotice(`Backup ready (${count} entries).`);
          return;
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(`Backup triggered (${count} entries). If no file appeared, tap "Copy backup".`);
    } catch (err) {
      setNotice(`Export failed: ${(err as Error)?.message || 'Unknown error'}`);
    }
  };

  const handleCopyBackup = async () => {
    try {
      const { json, count } = await buildBackupJson();
      await navigator.clipboard.writeText(json);
      setNotice(`Copied backup (${count} entries). Paste into Notes or a .json file.`);
    } catch {
      setNotice('Could not copy backup to clipboard.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (data.app !== 'Petal Days' || !Array.isArray(data.entries)) {
        setNotice('That file is not a valid Petal Days backup.');
        return;
      }

      if (Array.isArray(data.moods)) {
        for (const m of data.moods as Mood[]) {
          await saveMood(m);
        }
      }

      for (const entry of data.entries as DiaryEntry[]) {
        await saveEntry(entry);
      }

      if (data.settings) {
        setSettings(data.settings);
        await saveSettings(data.settings);
      }

      if (typeof data.themeId === 'string') {
        setThemeId(data.themeId);
      }

      onMoodsChanged();
      setNotice(`Restored ${data.entries.length} entries successfully.`);
    } catch {
      setNotice('Could not read backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSavePin = async () => {
    const clean = newPin.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4) {
      setNotice('Enter exactly 4 digits for your PIN.');
      return;
    }
    const hashed = await hashPin(clean);
    localStorage.setItem('petal-days-pin-hash', hashed);
    setHasPin(true);
    setNewPin('');
    setNotice('App lock enabled.');
  };

  const handleRemovePin = () => {
    localStorage.removeItem('petal-days-pin-hash');
    setHasPin(false);
    setNewPin('');
    setNotice('App lock turned off.');
  };

  return (
    <section>
      <h1 className="heading">Settings</h1>
      <p className="subtitle">Moods, gentle reminders & privacy</p>

      {notice && (
        <p className="subtitle" style={{ color: 'var(--plum)', fontWeight: 600 }}>
          {notice}
        </p>
      )}

      {/* Theme Picker */}
      <div className="settings-card">
        <h2 className="card-title">Theme</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 8
          }}
        >
          {APP_THEMES.map((t) => {
            const active = t.id === themeId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setThemeId(t.id);
                  setNotice(`Theme set to ${t.name}.`);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 12,
                  border: active ? `2px solid ${t.accent}` : '1px solid #dfd5c7',
                  backgroundColor: t.card,
                  color: t.accent,
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer'
                }}
              >
                <span
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    backgroundColor: t.bg,
                    border: `1.5px solid ${t.accent}`,
                    flexShrink: 0
                  }}
                />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Reminder */}
      <div className="settings-card">
        <h2 className="card-title">Daily reminder</h2>
        <div className="settings-row">
          <span>Remind me once a day</span>
          <input
            type="checkbox"
            checked={settings.reminderEnabled}
            onChange={(e) => handleToggleReminder(e.target.checked)}
          />
        </div>
        {settings.reminderEnabled && (
          <div className="settings-row" style={{ marginTop: 10 }}>
            <span>Time</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <select
                className="time-input"
                aria-label="Hour"
                value={selectedHour}
                onChange={(e) =>
                  handleTimeChange(`${e.target.value}:${selectedMinute}`)
                }
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
              <span>:</span>
              <select
                className="time-input"
                aria-label="Minute"
                value={selectedMinute}
                onChange={(e) =>
                  handleTimeChange(`${selectedHour}:${e.target.value}`)
                }
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Mood */}
      <div className="settings-card">
        <h2 className="card-title">{editingId ? 'Edit mood' : 'Add a mood'}</h2>
        <div className="mood-form-top">
          <Flower type={flower} color={color} size={48} />
          <input
            type="text"
            className="text-input"
            placeholder="Mood name (e.g. cozy)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="picker-label">Flower</div>
        <div className="flower-picker-grid">
          {FLOWER_OPTIONS.map((f) => (
            <button
              key={f}
              type="button"
              className={`mini-choice ${flower === f ? 'selected' : ''}`}
              onClick={() => setFlower(f)}
              aria-label={f}
            >
              <Flower type={f} color={color} size={28} />
            </button>
          ))}
        </div>

        <div className="picker-label">Color</div>
        <div className="color-picker-row">
          {COLOR_OPTIONS.map((c) => (
            <button
              key={c}
              type="button"
              className={`color-dot ${color === c ? 'selected' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
              aria-label={c}
            />
          ))}
        </div>

        <div className="save-bar" style={{ marginTop: 12 }}>
          <button type="button" className="btn-save" onClick={handleSaveMood}>
            {editingId ? 'Update mood' : 'Add mood'}
          </button>
          {editingId && (
            <button type="button" className="btn-pill soft" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Existing Moods */}
      <div className="settings-card">
        <h2 className="card-title">Your moods</h2>
        <div className="mood-list">
          {moods.map((mood) => (
            <div className={`mood-list-row ${mood.hidden ? 'hidden-mood' : ''}`} key={mood.id}>
              <div className="mood-list-info">
                <Flower type={mood.flower} color={mood.color} size={32} />
                <span>{mood.name}</span>
              </div>
              <div className="photo-actions">
                <button
                  type="button"
                  className="btn-pill soft"
                  onClick={() => startEdit(mood)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn-pill soft"
                  onClick={() => handleToggleHide(mood)}
                >
                  {mood.hidden ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* App Lock (Offline PIN) */}
      <div className="settings-card">
        <h2 className="card-title">App lock (PIN)</h2>
        <p className="subtitle" style={{ marginTop: 0, marginBottom: 10 }}>
          {hasPin
            ? 'Your diary is locked with a 4-digit PIN when opened.'
            : 'Protect your diary with an offline 4-digit PIN.'}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder={hasPin ? 'New 4-digit PIN' : '4-digit PIN'}
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="text-input"
            style={{ width: 130, letterSpacing: 4, textAlign: 'center' }}
          />
          <button type="button" className="btn-pill" onClick={handleSavePin}>
            {hasPin ? 'Change PIN' : 'Enable lock'}
          </button>
          {hasPin && (
            <button type="button" className="btn-pill soft" onClick={handleRemovePin}>
              Remove lock
            </button>
          )}
        </div>
      </div>

      {/* Offline Backup & Restore */}
      <div className="settings-card">
        <h2 className="card-title">Offline backup & restore</h2>
        <p className="subtitle" style={{ marginTop: 0, marginBottom: 10 }}>
          Save all your photos, notes, and moods into one file so you can restore them anytime.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn-pill" onClick={handleExportBackup}>
            Export backup
          </button>
          <button type="button" className="btn-pill soft" onClick={handleCopyBackup}>
            Copy backup
          </button>
          <button
            type="button"
            className="btn-pill soft"
            onClick={() => fileInputRef.current?.click()}
          >
            Restore backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportBackup}
            style={{ display: 'none' }}
          />
        </div>
      </div>

      {/* About */}
      <div className="settings-card">
        <h2 className="card-title">About Petal Days</h2>
        <p className="subtitle" style={{ margin: 0 }}>
          100% offline photo-a-day diary. No accounts, no ads, no analytics, and no internet permission.
          All artwork and code are original and stored locally on your device.
        </p>
      </div>

      {/* Made with love + Instagram Handle Footer */}
      <footer
        style={{
          marginTop: 20,
          marginBottom: 12,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          fontSize: 13,
          opacity: 0.8
        }}
      >
        <span>made with love ❤</span>
        <a
          href="https://instagram.com/themonkandthemischief"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: 'inherit',
            textDecoration: 'none',
            fontWeight: 600
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
          <span>@themonkandthemischief</span>
        </a>
      </footer>
    </section>
  );
};
