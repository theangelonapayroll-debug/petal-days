import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    getAllEntries().then((list) => {
      setEntries(list.sort((a, b) => b.date.localeCompare(a.date)));
    });
  }, [refreshTick]);

  const getFrame = (frameId?: string) =>
    POLAROID_FRAMES.find((f) => f.id === frameId) ?? POLAROID_FRAMES[0];

  return (
    <section>
      <div style={{ marginBottom: 12 }}>
        <h1 className="heading" style={{ marginBottom: 2 }}>
          Memories
        </h1>
        <p className="subtitle" style={{ margin: 0 }}>
          {entries.length} {entries.length === 1 ? 'moment' : 'moments'} saved
        </p>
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
            Save a photo on Today to watch your scrapbook grow.
          </p>
        </div>
      )}

      {entries.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 14,
            marginTop: 12
          }}
        >
          {entries.map((entry, idx) => {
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
          })}
        </div>
      )}
    </section>
  );
};
