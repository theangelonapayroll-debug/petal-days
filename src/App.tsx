import React, { useCallback, useEffect, useState } from 'react';
import { getMoods } from './db';
import { Mood, formatDateKey } from './types';
import { TodayScreen } from './components/TodayScreen';
import { GardenScreen } from './components/GardenScreen';
import { MemoriesScreen } from './components/MemoriesScreen';
import { RecapScreen } from './components/RecapScreen';
import { SettingsScreen } from './components/SettingsScreen';

type Tab = 'today' | 'garden' | 'memories' | 'recap' | 'settings';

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

      {tab === 'memories' && (
        <MemoriesScreen
          moods={moods}
          refreshTick={refreshTick}
          onSelectDate={(selected) => {
            setDateKey(selected);
            setTab('today');
          }}
        />
      )}

      {tab === 'recap' && (
        <RecapScreen
          moods={moods}
          refreshTick={refreshTick}
          onSelectDate={(selected) => {
            setDateKey(selected);
            setTab('today');
          }}
        />
      )}

      {tab === 'settings' && (
        <SettingsScreen moods={moods} onMoodsChanged={loadMoods} />
      )}

      <nav
        className="bottom-nav"
        aria-label="Main navigation"
        style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}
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
          className={`nav-btn ${tab === 'memories' ? 'active' : ''}`}
          onClick={() => setTab('memories')}
        >
          Memories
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
