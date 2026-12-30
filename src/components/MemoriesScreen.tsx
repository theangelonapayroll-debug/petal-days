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
  // 4 layered arcs from back-top to front-bottom so every flower is visible & tappable
  const rings = [
    { count: Math.ceil(totalDays * 0.28), radiusX: 39, radiusY: 36, startDeg: -158, endDeg: -22, yBase: 55, z: 1 },
    { count: Math.ceil(totalDays * 0.28), radiusX: 30, radiusY: 28, startDeg: -152, endDeg: -28, yBase: 56, z: 2 },
    { count: Math.ceil(totalDays * 0.24), radiusX: 20, radiusY: 20, startDeg: -145, endDeg: -35, yBase: 58, z: 3 },
    { count: totalDays, radiusX: 11, radiusY: 11, startDeg: -135, endDeg: -45, yBase: 57, z: 4 }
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
      // Tilt slightly outward like stems fanned in a real hand-tied bouquet
      const angle = ((deg + 90) / 68) * 32;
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
                    {monthEntries.length} / {totalDays} blooming
                  </span>
                </div>

                {/* Bundled Bouquet Canvas */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '1 / 1.05',
                    backgroundColor: '#faf5ec',
                    borderRadius: 14,
                    overflow: 'hidden'
                  }}
                >
                  {/* Stems SVG radiating from tied knot (50, 77) to every flower/bud */}
                  <svg
                    viewBox="0 0 100 105"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      pointerEvents: 'none',
                      zIndex: 0
                    }}
                  >
                    {spots.map((spot, idx) => {
                      const day = idx + 1;
                      const isFilled = entryByDay.has(day);
                      const targetY = spot.y * 1.05;
                      const ctrlX = (50 + spot.x) / 2;
                      const ctrlY = (78 + targetY) / 2 + 4;
                      return (
                        <path
                          key={`stem-${day}`}
                          d={`M 50 96 Q 50 82, 50 76 Q ${ctrlX} ${ctrlY}, ${spot.x} ${targetY}`}
                          fill="none"
                          stroke={isFilled ? '#5e8c54' : '#b7c2aa'}
                          strokeWidth={isFilled ? 1.1 : 0.7}
                          strokeLinecap="round"
                          opacity={isFilled ? 0.9 : 0.55}
                        />
                      );
                    })}

                    {/* Exposed bottom stem ends peeking below paper wrap */}
                    <path d="M 46 86 L 44 98" stroke="#4f7846" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M 48 86 L 47 99" stroke="#5e8c54" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M 50 86 L 50 100" stroke="#486e40" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M 52 86 L 53 99" stroke="#5e8c54" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M 54 86 L 56 98" stroke="#4f7846" strokeWidth="1.5" strokeLinecap="round" />

                    {/* Kraft paper wrap */}
                    <path
                      d="M 30 57 L 42 88 L 58 88 L 70 57 L 50 64 Z"
                      fill="#d8b993"
                      stroke="#b5926b"
                      strokeWidth="0.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 35 61 L 46 88 L 54 88 L 65 61 L 50 66 Z"
                      fill="#e5caa7"
                      opacity="0.7"
                    />

                    {/* Twine ribbon & bow */}
                    <path
                      d="M 40.5 76 Q 50 79.5 59.5 76"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 50 77.5 C 43 72, 38 76, 44 80 C 46 81, 48 79, 50 77.5 Z"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M 50 77.5 C 57 72, 62 76, 56 80 C 54 81, 52 79, 50 77.5 Z"
                      fill="none"
                      stroke="#9c734e"
                      strokeWidth="1.5"
                    />
                    <path d="M 49.5 78.5 L 46 86" fill="none" stroke="#9c734e" strokeWidth="1.3" strokeLinecap="round" />
                    <path d="M 50.5 78.5 L 54 86" fill="none" stroke="#9c734e" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>

                  {/* Flowers & Buds positioned in the canopy */}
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
                            size={30}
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
                              opacity: 0.85
                            }}
                          />
                        )}
                        <span
                          style={{
                            position: 'absolute',
                            bottom: -4,
                            right: -4,
                            minWidth: 14,
                            height: 14,
                            padding: '0 2px',
                            borderRadius: 999,
                            backgroundColor: entry ? '#fffdf8' : '#f2eadc',
                            border: '1px solid #cbbca6',
                            fontSize: 8,
                            fontWeight: 700,
                            color: entry ? '#4a3b30' : '#8f8478',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            lineHeight: 1,
                            transform: `rotate(${-spot.angle}deg)`
                          }}
                        >
                          {day}
                        </span>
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
                      zIndex: 6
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
