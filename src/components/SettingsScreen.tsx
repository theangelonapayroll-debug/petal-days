import React, { useEffect, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { getSettings, saveMood, saveSettings } from '../db';
import { AppSettings, FlowerType, Mood } from '../types';
import { Flower } from './Flower';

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

  // Mood form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [flower, setFlower] = useState<FlowerType>('cosmos');
  const [color, setColor] = useState(COLOR_OPTIONS[0]);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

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

  return (
    <section>
      <h1 className="heading">Settings</h1>
      <p className="subtitle">Moods, gentle reminders & privacy</p>

      {notice && (
        <p className="subtitle" style={{ color: 'var(--plum)', fontWeight: 600 }}>
          {notice}
        </p>
      )}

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
