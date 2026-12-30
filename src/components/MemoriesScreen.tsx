import React, { useEffect, useMemo, useState } from 'react';
import { getAllEntries } from '../db';
import {
  DiaryEntry,
  Mood,
  POLAROID_FRAMES,
  formatDisplayDate
} from '../types';

interface MemoriesScreenProps {
  moods: Mood[];
  refreshTick: number;
  onSelectDate: (date: string) => void;
}

export const MemoriesScreen: React.FC<MemoriesScreenProps> = ({
  refreshTick,
  onSelectDate
}) => {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [view, setView] = useState<'timeline' | 'scrapbook'>('timeline');

  useEffect(() => {
    getAllEntries().then((list) => {
      setEntries(list.sort((a, b) => b.date.localeCompare(a.date)));
    });
  }, [refreshTick]);

  const groupedByMonth = useMemo(() => {
    const map = new Map<string, DiaryEntry[]>();
    entries.forEach((entry) => {
      const monthKey = entry.date.slice(0, 7);
      const list = map.get(monthKey) ?? [];
      list.push(entry);
      map.set(monthKey, list);
    });
    return Array.from(map.entries());
  }, [entries]);

  const formatMonth = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric'
    });
  };

  const getFrame = (frameId?: string) =>
    POLAROID_FRAMES.find((f) => f.id === frameId) ?? POLAROID_FRAMES[0];

  const renderPolaroidCard = (entry: DiaryEntry, idx: number) => {
    const frame = getFrame(entry.frameId);
    const tilt = idx % 2 === 0 ? '-1.5deg' : '1.5deg';
    return (
      <button
        key={entry.date}
        type="button"
        onClick={() => onSelectDate(entry.date)}
        style={{
          position: 'relative',
          backgroundColor: frame.bg,
          border: `1px solid ${frame.border}`,
          borderRadius: 6,
          padding: '8px 8px 14px',
          boxShadow: '0 4px 10px rgba(0,0,0,0.08)',
          transform: `rotate(${tilt})`,
          cursor: 'pointer',
          textAlign: 'center'
        }}
      >
        {frame.hasTape && (
          <div
            style={{
              position: 'absolute',
              top: -7,
              left: '50%',
              transform: 'translateX(-50%) rotate(-2deg)',
              width: 40,
              height: 12,
              backgroundColor: 'rgba(232, 200, 130, 0.72)',
              borderRadius: 2
            }}
          />
        )}
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            overflow: 'hidden',
            borderRadius: 3,
            backgroundColor: '#eee'
          }}
        >
          <img
            src={entry.photoPath}
            alt={entry.caption || entry.date}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {(entry.stickers ?? []).map((s) => (
            <span
              key={s.id}
              style={{
                position: 'absolute',
                left: `${s.x}%`,
                top: `${s.y}%`,
                transform: `translate(-50%, -50%) rotate(${s.rotation}deg)`,
                fontSize: 18,
                pointerEvents: 'none'
              }}
            >
              {s.emoji}
            </span>
          ))}
        </div>
        {entry.caption && (
          <p
            style={{
              margin: '6px 2px 2px',
              fontSize: 12,
              color: frame.textColor,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {entry.caption}
          </p>
        )}
        <span style={{ fontSize: 10, color: '#9a9085' }}>
          {formatDisplayDate(entry.date)}
        </span>
      </button>
    );
  };

  return (
    <section>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12
        }}
      >
        <div>
          <h1 className="heading" style={{ marginBottom: 2 }}>
            Memories
          </h1>
          <p className="subtitle" style={{ margin: 0 }}>
            {entries.length} {entries.length === 1 ? 'moment' : 'moments'} saved
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`btn-pill ${view === 'timeline' ? '' : 'soft'}`}
            onClick={() => setView('timeline')}
            style={{ fontSize: 12, padding: '6px 12px' }}
          >
            Timeline
          </button>
          <button
            type="button"
            className={`btn-pill ${view === 'scrapbook' ? '' : 'soft'}`}
            onClick={() => setView('scrapbook')}
            style={{ fontSize: 12, padding: '6px 12px' }}
          >
            Scrapbook
          </button>
        </div>
      </div>

      {entries.length === 0 && (
        <div
          style={{
            padding: 28,
            borderRadius: 16,
            border: '1px dashed #d8cfc2',
            textAlign: 'center',
            marginTop: 16
          }}
        >
          <div style={{ fontSize: 32 }}>🌱</div>
          <p className="subtitle" style={{ marginTop: 8 }}>
            Save a photo on Today to watch your timeline and scrapbook grow.
          </p>
        </div>
      )}

      {/* Timeline: month-by-month polaroid scrapbook (no bouquet) */}
      {view === 'timeline' && entries.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 12 }}>
          {groupedByMonth.map(([monthKey, monthEntries]) => (
            <div key={monthKey}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 10
                }}
              >
                <strong style={{ fontSize: 16, color: '#3f3831' }}>
                  {formatMonth(monthKey)}
                </strong>
                <span style={{ fontSize: 12, color: '#8f8478' }}>
                  {monthEntries.length}{' '}
                  {monthEntries.length === 1 ? 'moment' : 'moments'}
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: 14
                }}
              >
                {monthEntries.map((entry, idx) => renderPolaroidCard(entry, idx))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Scrapbook: unchanged all-entries polaroid grid */}
      {view === 'scrapbook' && entries.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 14,
            marginTop: 12
          }}
        >
          {entries.map((entry, idx) => renderPolaroidCard(entry, idx))}
        </div>
      )}
    </section>
  );
};
