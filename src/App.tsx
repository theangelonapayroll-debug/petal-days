import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { getMoods } from './db';
import { Mood, formatDateKey } from './types';
import { TodayScreen } from './components/TodayScreen';
import { GardenScreen } from './components/GardenScreen';
import { MemoriesScreen } from './components/MemoriesScreen';
import { RecapScreen } from './components/RecapScreen';
import { SettingsScreen } from './components/SettingsScreen';

type Tab = 'today' | 'garden' | 'memories' | 'recap' | 'settings';

const APK_RELEASE_URL =
  'https://github.com/theangelonapayroll-debug/petal-days/releases/latest';

export default function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [dateKey, setDateKey] = useState<string>(formatDateKey(new Date()));
  const [moods, setMoods] = useState<Mood[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const isWeb = !Capacitor.isNativePlatform();

  const loadMoods = useCallback(async () => {
    const list = await getMoods();
    setMoods(list);
  }, []);

  useEffect(() => {
    loadMoods();
  }, [loadMoods]);

  return (
    <div className="app-shell">
      {isWeb && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '8px 12px',
            marginBottom: 12,
            borderRadius: 12,
            backgroundColor: 'rgba(255, 250, 245, 0.92)',
            border: '1px solid #ece6dc'
          }}
        >
          <span style={{ fontSize: 12, color: '#5c4d42' }}>
            Want Petal Days offline on your phone?
          </span>
          <a
            href={APK_RELEASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-pill"
            style={{
              fontSize: 12,
              padding: '5px 12px',
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
          >
            Download APK
          </a>
        </div>
      )}

      {tab === 'today' && (
        <TodayScreen
          dateKey={dateKey}
          moods={moods}
          onDateChange={setDateKey}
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
