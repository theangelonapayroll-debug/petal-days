import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { getMoods } from './db';
import { Mood, formatDateKey } from './types';
import { TodayScreen } from './components/TodayScreen';
import { GardenScreen } from './components/GardenScreen';
import { MemoriesScreen } from './components/MemoriesScreen';
import { RecapScreen } from './components/RecapScreen';
import { SettingsScreen } from './components/SettingsScreen';

type Tab = 'today' | 'garden' | 'memories' | 'settings';
type MemoriesView = 'timeline' | 'scrapbook';

const APK_RELEASE_URL =
  'https://github.com/theangelonapayroll-debug/petal-days/releases/latest';
const PIN_STORAGE_KEY = 'petal-days-pin-hash';

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`petal-days:${pin}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [memoriesView, setMemoriesView] = useState<MemoriesView>('timeline');
  const [dateKey, setDateKey] = useState<string>(formatDateKey(new Date()));
  const [moods, setMoods] = useState<Mood[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  // App lock state
  const [isLocked, setIsLocked] = useState<boolean>(
    () => Boolean(localStorage.getItem(PIN_STORAGE_KEY))
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const isWeb = !Capacitor.isNativePlatform();

  const loadMoods = useCallback(async () => {
    const list = await getMoods();
    setMoods(list);
  }, []);

  useEffect(() => {
    loadMoods();
  }, [loadMoods]);

  // Re-lock when app comes back from background (if PIN is enabled)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && localStorage.getItem(PIN_STORAGE_KEY)) {
        setIsLocked(true);
        setPinInput('');
        setPinError('');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const handlePinDigit = async (digit: string) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError('');

    if (next.length === 4) {
      const storedHash = localStorage.getItem(PIN_STORAGE_KEY);
      const inputHash = await hashPin(next);
      if (inputHash === storedHash) {
        setIsLocked(false);
        setPinInput('');
        setPinError('');
      } else {
        setPinError('Incorrect PIN. Try again.');
        setTimeout(() => setPinInput(''), 250);
      }
    }
  };

  if (isLocked) {
    return (
      <div
        className="app-shell"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center'
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 8 }}>🔒</div>
        <h1 className="heading" style={{ marginBottom: 4 }}>
          Petal Days
        </h1>
        <p className="subtitle" style={{ marginBottom: 20 }}>
          Enter your 4-digit PIN to unlock
        </p>

        {/* PIN dots */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 12 }}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor:
                  i < pinInput.length ? 'var(--accent, #4a3b30)' : 'transparent',
                border: '2px solid var(--accent, #4a3b30)',
                transition: 'background-color 120ms ease'
              }}
            />
          ))}
        </div>

        <p
          style={{
            minHeight: 18,
            fontSize: 12,
            color: '#b84b4b',
            margin: '0 0 18px'
          }}
        >
          {pinError}
        </p>

        {/* Number pad */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 68px)',
            gap: 12
          }}
        >
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(
            (key, idx) =>
              key === '' ? (
                <div key={idx} />
              ) : (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === '⌫') {
                      setPinInput((p) => p.slice(0, -1));
                      setPinError('');
                    } else {
                      handlePinDigit(key);
                    }
                  }}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    border: '1px solid #dfd5c7',
                    backgroundColor: 'rgba(255, 250, 245, 0.95)',
                    color: '#4a3b30',
                    fontSize: key === '⌫' ? 20 : 22,
                    fontWeight: 600,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(74, 59, 48, 0.08)'
                  }}
                >
                  {key}
                </button>
              )
          )}
        </div>
      </div>
    );
  }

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
        <div>
          {/* Timeline | Scrapbook toggle + Settings gear icon (Memories tab only) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 14
            }}
          >
            <div
              role="tablist"
              aria-label="Memories view"
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 4,
                padding: 4,
                borderRadius: 999,
                backgroundColor: 'rgba(232, 223, 210, 0.7)',
                border: '1px solid #e2d8ca'
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={memoriesView === 'timeline'}
                onClick={() => setMemoriesView('timeline')}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '7px 12px',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor:
                    memoriesView === 'timeline' ? '#fffaf5' : 'transparent',
                  color: memoriesView === 'timeline' ? '#4a3b30' : '#7a6a5c',
                  boxShadow:
                    memoriesView === 'timeline'
                      ? '0 2px 6px rgba(74, 59, 48, 0.1)'
                      : 'none',
                  transition: 'background-color 150ms ease, color 150ms ease'
                }}
              >
                Timeline
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={memoriesView === 'scrapbook'}
                onClick={() => setMemoriesView('scrapbook')}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '7px 12px',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor:
                    memoriesView === 'scrapbook' ? '#fffaf5' : 'transparent',
                  color: memoriesView === 'scrapbook' ? '#4a3b30' : '#7a6a5c',
                  boxShadow:
                    memoriesView === 'scrapbook'
                      ? '0 2px 6px rgba(74, 59, 48, 0.1)'
                      : 'none',
                  transition: 'background-color 150ms ease, color 150ms ease'
                }}
              >
                Scrapbook
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTab('settings')}
              aria-label="Open settings"
              title="Settings"
              style={{
                flexShrink: 0,
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid #e6dfd3',
                backgroundColor: 'rgba(255, 250, 245, 0.92)',
                color: '#4a3b30',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(74, 59, 48, 0.08)'
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="3.2" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>
          </div>

          {memoriesView === 'timeline' ? (
            <MemoriesScreen
              moods={moods}
              refreshTick={refreshTick}
              onSelectDate={(selected) => {
                setDateKey(selected);
                setTab('today');
              }}
            />
          ) : (
            <RecapScreen
              moods={moods}
              refreshTick={refreshTick}
              onSelectDate={(selected) => {
                setDateKey(selected);
                setTab('today');
              }}
            />
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div>
          <div style={{ marginBottom: 10 }}>
            <button
              type="button"
              onClick={() => setTab('memories')}
              className="btn-pill"
              style={{
                fontSize: 13,
                padding: '5px 12px',
                cursor: 'pointer'
              }}
            >
              ← Back
            </button>
          </div>
          <SettingsScreen moods={moods} onMoodsChanged={loadMoods} />
        </div>
      )}

      <nav
        className="bottom-nav"
        aria-label="Main navigation"
        style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}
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
      </nav>
    </div>
  );
}
