import React, { useCallback, useEffect, useState } from 'react';
import { getMoods } from './db';
import { Mood, formatDateKey } from './types';
import { TodayScreen } from './components/TodayScreen';
import { GardenScreen } from './components/GardenScreen';
import { SettingsScreen } from './components/SettingsScreen';

type Tab = 'today' | 'garden' | 'recap' | 'settings';

export default function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [dateKey, setDateKey] = useState<string>(formatDateKey(new Date()));
  const [moods, setMoods] = useState<Mood[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadMoods = useCallback(async () => {
    const list = await getMoods();
    setMoods(list);
  }, []);

  useEffect(() => {
    loadMoods();
  }, [loadMoods]);

  return (
    <div className="app-shell">
      {tab === 'today' && (
        <TodayScreen
          dateKey={dateKey}
          moods={moods}
          onSaved={() => setRefreshTick((t) => t + 1)}
        />
      )}

      {tab === 'garden' && (
        <GardenScreen
          moods={moods}
          refreshTick={refreshTick}
          onSelectDate={(selected) => {
            setDateKey(selected);
            setTab('today');
          }}
        />
      )}

      {tab === 'recap' && (
        <section>
          <h1 className="heading">Your year in bloom</h1>
          <p className="subtitle">Recaps, Memories, and Backup are coming up next.</p>
        </section>
      )}

      {tab === 'settings' && (
        <SettingsScreen moods={moods} onMoodsChanged={loadMoods} />
      )}

      <nav
        className="bottom-nav"
        aria-label="Main navigation"
        style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
      >
        <button
          type="button"
          className={`nav-btn ${tab === 'today' ? 'active' : ''}`}
          onClick={() => {
            setDateKey(formatDateKey(new Date()));
            setTab('today');
          }}
        >
          Today
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'garden' ? 'active' : ''}`}
          onClick={() => setTab('garden')}
        >
          Garden
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'recap' ? 'active' : ''}`}
          onClick={() => setTab('recap')}
        >
          Recap
        </button>
        <button
          type="button"
          className={`nav-btn ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          Settings
        </button>
      </nav>
    </div>
  );
}
