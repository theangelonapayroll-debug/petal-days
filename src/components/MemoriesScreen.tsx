import React, { useEffect, useMemo, useState } from 'react';
import { getAllEntries } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  POLAROID_FRAMES,
  formatDisplayDate
} from '../types';
import { Flower } from './Flower.tsx';

interface MemoriesScreenProps {
  moods: Mood[];
  refreshTick: number;
  onSelectDate: (date: string) => void;
}

interface BouquetSpot {
  x: number; // % from left
  y: number; // % from top
  angle: number; // deg rotation from bouquet center
  z: number;
}

/**
 * Generates exact, well-distributed bouquet canopy coordinates
 * fanning out naturally from the wrapped stem center (50%, 76%).
 */
const getBouquetSpots = (totalDays: number): BouquetSpot[] => {
  const spots: BouquetSpot[] = [];
  const rings = [
    { count: Math.ceil(totalDays * 0.28), radiusX: 38, radiusY: 35, startDeg: -158, endDeg: -22, yBase: 55, z: 2 },
    { count: Math.ceil(totalDays * 0.28), radiusX: 29, radiusY: 27, startDeg: -152, endDeg: -28, yBase: 56, z: 3 },
    { count: Math.ceil(totalDays * 0.24), radiusX: 19, radiusY: 19, startDeg: -145, endDeg: -35, yBase: 57, z: 4 },
    { count: totalDays, radiusX: 10, radiusY: 10, startDeg: -135, endDeg: -45, yBase: 56, z: 5 }
  ];

  let placed = 0;
  for (const ring of rings) {
    const remaining = totalDays - placed;
    if (remaining <= 0) break;
    const n = Math.min(ring.count, remaining);

    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const deg = ring.startDeg + (ring.endDeg - ring.startDeg) * t;
      const rad = (deg * Math.PI) / 180;
      const x = 50 + Math.cos(rad) * ring.radiusX;
      const y = ring.yBase + Math.sin(rad) * ring.radiusY;
      const angle = ((deg + 90) / 68) * 30;
      spots.push({ x, y, angle, z: ring.z });
      placed++;
    }
  }

  return spots;
};

export const MemoriesScreen: React.FC<MemoriesScreenProps> = ({
  moods,
  refreshTick,
  onSelectDate
}) => {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [view, setView] = useState<'scrapbook' | 'bouquet'>('scrapbook');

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

  const formatShortMonth = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-GB', {
      month: 'short',
      year: 'numeric'
    });
  };

  const getDaysInMonth = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    return new Date(y, m, 0).getDate();
  };

  const getMood = (moodId: string | null) =>
    moods.find((m) => m.id === moodId) ?? DEFAULT_DAISY_MOOD;

  const getFrame = (frameId?: string) =>
    POLAROID_FRAMES.find((f) => f.id === frameId) ?? POLAROID_FRAMES[0];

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
            className={`btn-pill ${view === 'scrapbook' ? '' : 'soft'}`}
            onClick={() => setView('scrapbook')}
            style={{ fontSize: 12, padding: '6px 12px' }}
          >
            Scrapbook
          </button>
          <button
            type="button"
            className={`btn-pill ${view === 'bouquet' ? '' : 'soft'}`}
            onClick={() => setView('bouquet')}
            style={{ fontSize: 12, padding: '6px 12px' }}
          >
            Bouquet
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
            Save a photo on Today to watch your scrapbook and bouquets grow.
          </p>
        </div>
      )}

      {view === 'scrapbook' && entries.length > 0 && (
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

      {view === 'bouquet' && entries.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 12 }}>
          {groupedByMonth.map(([monthKey, monthEntries]) => {
            const totalDays = getDaysInMonth(monthKey);
            const budsCount = totalDays - monthEntries.length;
            const entryByDay = new Map<number, DiaryEntry>();
            monthEntries.forEach((e) => {
              const dayNum = Number(e.date.slice(8, 10));
              entryByDay.set(dayNum, e);
            });

            const spots = getBouquetSpots(totalDays);

            return (
              <div
                key={monthKey}
                style={{
                  backgroundColor: '#fffdf9',
                  border: '1px dashed #dfd4c4',
                  borderRadius: 18,
                  padding: '14px 14px 16px',
                  boxShadow: '0 4px 14px rgba(74, 59, 48, 0.06)'
                }}
              >
                {/* Header */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    paddingBottom: 10,
                    borderBottom: '1px solid #efe7db',
                    marginBottom: 8
                  }}
                >
                  <strong style={{ fontSize: 17, color: '#3f3831', fontFamily: 'Georgia, serif' }}>
                    {formatMonth(monthKey)}
                  </strong>
                  <span style={{ fontSize: 12, color: '#8f8478' }}>
                    {monthEntries.length} / {totalDays} flowers blooming
                  </span>
                </div>

                {/* Bundled Bouquet Canvas */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1 / 1.06',
                    backgroundColor: '#faf5ec',
                    borderRadius: 14,
                    overflow: 'hidden'
                  }}
                >
                  {/* Foliage, stems, kraft wrap, and twine bow */}
                  <svg
                    viewBox="0 0 100 106"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      pointerEvents: 'none',
                      zIndex: 1
                    }}
                  >
                    {/* Soft background greenery leaves */}
                    <g fill="#8ea87c" opacity="0.5">
                      <ellipse cx="22" cy="40" rx="8" ry="3.2" transform="rotate(-38 22 40)" />
                      <ellipse cx="78" cy="40" rx="8" ry="3.2" transform="rotate(38 78 40)" />
                      <ellipse cx="32" cy="24" rx="7" ry="2.8" transform="rotate(-62 32 24)" />
                      <ellipse cx="68" cy="24" rx="7" ry="2.8" transform="rotate(62 68 24)" />
                      <ellipse cx="18" cy="54" rx="7" ry="2.8" transform="rotate(-20 18 54)" />
                      <ellipse cx="82" cy="54" rx="7" ry="2.8" transform="rotate(20 82 54)" />
                    </g>

                    {/* Stems radiating from tied knot (50, 77) */}
                    {spots.map((spot, idx) => {
                      const day = idx + 1;
                      const isFilled = entryByDay.has(day);
                      const targetY = spot.y * 1.06;
                      const ctrlX = (50 + spot.x) / 2;
                      const ctrlY = (78 + targetY) / 2 + 4;
                      return (
                        <path
                          key={`stem-${day}`}
                          d={`M 50 97 Q 50 83, 50 77 Q ${ctrlX} ${ctrlY}, ${spot.x} ${targetY}`}
                          fill="none"
                          stroke={isFilled ? '#5e8c54' : '#aebfa0'}
                          strokeWidth={isFilled ? 1.15 : 0.75}
                          strokeLinecap="round"
                          opacity={isFilled ? 0.92 : 0.6}
                        />
                      );
                    })}

                    {/* Back kraft-paper layer */}
                    <path
                      d="M 27 56 L 41 88 L 59 88 L 73 56 L 50 63 Z"
                      fill="#c8a67e"
                      stroke="#a3825c"
                      strokeWidth="0.7"
                      strokeLinejoin="round"
                    />

                    {/* Exposed bottom stem ends peeking below wrap */}
                    <path d="M 45 87 L 43 99" stroke="#4f7846" strokeWidth="1.4" strokeLinecap="round" />
                    <path d="M 47.5 87 L 46.5 100" stroke="#5e8c54" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M 50 87 L 50 101" stroke="#486e40" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M 52.5 87 L 53.5 100" stroke="#5e8c54" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M 55 87 L 57 99" stroke="#4f7846" strokeWidth="1.4" strokeLinecap="round" />

                    {/* Front folded kraft-paper wrap */}
                    <path
                      d="M 31 59 L 43 88 L 57 88 L 69 59 L 50 67 Z"
                      fill="#dfbe97"
                      stroke="#b5926b"
                      strokeWidth="0.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 36 63 L 47 88 L 53 88 L 64 63 L 50 68.5 Z"
                      fill="#ebd1b2"
                      opacity="0.75"
                    />

                    {/* Twine tie & bow */}
                    <path
                      d="M 40.5 76.5 Q 50 80 59.5 76.5"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 50 78 C 42.5 72.5, 37.5 76.5, 43.5 80.5 C 45.8 81.5, 48 79.5, 50 78 Z"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M 50 78 C 57.5 72.5, 62.5 76.5, 56.5 80.5 C 54.2 81.5, 52 79.5, 50 78 Z"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="1.6"
                    />
                    <path d="M 49.5 79 L 45.5 86.5" fill="none" stroke="#9c734e" strokeWidth="1.3" strokeLinecap="round" />
                    <path d="M 50.5 79 L 54.5 86.5" fill="none" stroke="#9c734e" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>

                  {/* Flowers & Buds (no date badges) */}
                  {spots.map((spot, idx) => {
                    const day = idx + 1;
                    const dateKey = `${monthKey}-${String(day).padStart(2, '0')}`;
                    const entry = entryByDay.get(day);
                    const mood = entry ? getMood(entry.moodId) : null;

                    return (
                      <button
                        key={dateKey}
                        type="button"
                        onClick={() => onSelectDate(dateKey)}
                        title={entry && mood ? `${dateKey} — ${mood.name}` : `${dateKey} — bud`}
                        style={{
                          position: 'absolute',
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                          transform: `translate(-50%, -50%) rotate(${spot.angle}deg)`,
                          zIndex: spot.z,
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {entry && mood ? (
                          <Flower
                            type={mood.flower}
                            color={mood.color}
                            size={32}
                            withStem={false}
                            sway
                          />
                        ) : (
                          <span
                            style={{
                              width: 11,
                              height: 15,
                              borderRadius: '50% 50% 45% 45%',
                              backgroundColor: '#b7c7a5',
                              border: '1.5px solid #7f946c',
                              display: 'inline-block',
                              opacity: 0.9
                            }}
                          />
                        )}
                      </button>
                    );
                  })}

                  {/* Hanging paper tag on the ribbon */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '58%',
                      top: '77%',
                      transform: 'rotate(-8deg)',
                      backgroundColor: '#f5ead6',
                      border: '1px solid #cbb290',
                      borderRadius: 4,
                      padding: '3px 7px',
                      boxShadow: '0 2px 5px rgba(74, 59, 48, 0.14)',
                      fontSize: 9,
                      fontWeight: 700,
                      color: '#5a4635',
                      fontFamily: 'Georgia, serif',
                      lineHeight: 1.25,
                      pointerEvents: 'none',
                      zIndex: 7
                    }}
                  >
                    <div>{formatShortMonth(monthKey)}</div>
                    <div>
                      {monthEntries.length}/{totalDays}
                    </div>
                  </div>
                </div>

                {/* Footer summary pill */}
                <div
                  style={{
                    marginTop: 10,
                    padding: '6px 12px',
                    borderRadius: 999,
                    backgroundColor: '#f6eee1',
                    textAlign: 'center',
                    fontSize: 11,
                    fontStyle: 'italic',
                    color: '#6e6053',
                    fontFamily: 'Georgia, serif'
                  }}
                >
                  A bundled bouquet of your month’s days · {monthEntries.length} blooming, {budsCount} {budsCount === 1 ? 'bud' : 'buds'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
