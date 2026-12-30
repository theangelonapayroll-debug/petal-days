import React, { useEffect, useMemo, useState } from 'react';
import { getAllEntries } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  formatDateKey
} from '../types';
import { Flower } from './Flower';

interface GardenScreenProps {
  moods: Mood[];
  refreshTick: number;
  onSelectDate: (dateKey: string) => void;
}

// 4 balanced, symmetrical pointed-tip heart layouts (1 = soil plot, 0 = grass)
// Every active slot maps to a real day number with zero leftover empty boxes.
const HEART_BY_DAYS: Record<number, number[][]> = {
  // 31 days: 4 + 7 + 7 + 7 + 5 + 1 = 31
  31: [
    [0, 1, 1, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 0],
    [0, 0, 0, 1, 0, 0, 0]
  ],
  // 30 days: 4 + 7 + 7 + 5 + 4 + 3 (pointed): using 4+7+7+6+4+2? Better symmetrical 7-col odd rows:
  // 4 + 7 + 7 + 5 + 3 + 1 = 27; 4 + 6 + 7 + 6 + 4 + 2 = 29;
  // Using centered flex rows below allows perfectly symmetrical pointed tips for ALL 4 lengths:
  30: [
    [0, 1, 1, 0, 1, 1, 0], // 4
    [1, 1, 1, 1, 1, 1, 1], // 7 (11)
    [1, 1, 1, 1, 1, 1, 1], // 7 (18)
    [1, 1, 1, 1, 1, 1],    // 6 (24) centered
    [1, 1, 1, 1],          // 4 (28) centered
    [1],                   // wait -> use 3 then 1 below for crisp tip
  ],
  29: [],
  28: []
};

// Symmetrical centered row counts that sum EXACTLY to 28, 29, 30, and 31 days
// with a classic pointed tip (1 plot on the bottom row) for every single month!
const getHeartRowCounts = (daysInMonth: number): number[] => {
  switch (daysInMonth) {
    case 31:
      // 4 + 7 + 7 + 7 + 5 + 1 = 31
      return [4, 7, 7, 7, 5, 1];
    case 30:
      // 4 + 7 + 7 + 6 + 3 + 2 + 1? Better compact heart:
      // 4 + 6 + 7 + 6 + 4 + 2 + 1 = 30
      return [4, 6, 7, 6, 4, 2, 1];
    case 29:
      // 4 + 7 + 7 + 5 + 3 + 2 + 1 = 29
      return [4, 7, 7, 5, 3, 2, 1];
    case 28:
    default:
      // 4 + 6 + 6 + 5 + 4 + 2 + 1 = 28
      return [4, 6, 6, 5, 4, 2, 1];
  }
};

// Unused reference kept out of build warnings
void HEART_BY_DAYS;

export const GardenScreen: React.FC<GardenScreenProps> = ({
  moods,
  refreshTick,
  onSelectDate
}) => {
  const today = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(today);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [entriesMap, setEntriesMap] = useState<Record<string, DiaryEntry>>({});
  const [notice, setNotice] = useState<string>('');

  useEffect(() => {
    getAllEntries().then((list) => {
      const map: Record<string, DiaryEntry> = {};
      list.forEach((e) => {
        map[e.date] = e;
      });
      setEntriesMap(map);
    });
  }, [refreshTick]);

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-GB', {
    month: 'long'
  });

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Build exact pointed-tip heart rows for 28, 29, 30, or 31 days with ZERO empty boxes
  const heartRows = useMemo(() => {
    const counts = getHeartRowCounts(daysInMonth);
    let day = 1;
    return counts.map((count, rowIdx) => {
      const items: Array<{ day: number; dateKey: string; gapAfter?: boolean }> = [];
      for (let i = 0; i < count; i++) {
        if (day > daysInMonth) break;
        const dt = new Date(viewYear, viewMonth, day);
        items.push({
          day,
          dateKey: formatDateKey(dt),
          // Add a subtle grassy dip between the two top lobes on row 0
          gapAfter: rowIdx === 0 && i === 1
        });
        day++;
      }
      return items;
    });
  }, [viewYear, viewMonth, daysInMonth]);

  const bloomingCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    return Object.keys(entriesMap).filter((k) => k.startsWith(prefix)).length;
  }, [entriesMap, viewYear, viewMonth]);

  const goPrevMonth = () => {
    setNotice('');
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setNotice('');
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSpotClick = (dateKey: string) => {
    if (dateKey > todayKey) {
      setNotice('That day hasn’t arrived yet.');
      return;
    }
    if (!entriesMap[dateKey]) {
      setNotice('That day is still waiting for you.');
    } else {
      setNotice('');
    }
    onSelectDate(dateKey);
  };

  return (
    <section>
      <div className="garden-header">
        <div>
          <h1 className="heading">{monthName} garden</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            {bloomingCount} {bloomingCount === 1 ? 'flower is' : 'flowers are'} blooming
          </p>
        </div>
        <div className="garden-arrows">
          <button
            type="button"
            className="arrow-btn"
            onClick={goPrevMonth}
            aria-label="Previous month"
          >
            ‹
          </button>
          <button
            type="button"
            className="arrow-btn"
            onClick={goNextMonth}
            aria-label="Next month"
          >
            ›
          </button>
        </div>
      </div>

      {notice && (
        <p className="subtitle" style={{ marginTop: 0, marginBottom: 10 }}>
          {notice}
        </p>
      )}

      {/* Cozy Heart Courtyard */}
      <div
        style={{
          position: 'relative',
          borderRadius: 22,
          padding: '0 8px 18px',
          background:
            'radial-gradient(circle at 22% 20%, #d4ebb8 0%, #b7dc9a 52%, #9dc782 100%)',
          boxShadow:
            'inset 0 2px 10px rgba(74, 59, 48, 0.14), 0 8px 22px rgba(74, 59, 48, 0.14)',
          border: '3px solid #d9cbb8',
          overflow: 'hidden'
        }}
      >
        {/* Top Cottage Doorway & Stone Wall Scene (inline SVG, 100% offline) */}
        <svg
          viewBox="0 0 360 92"
          width="100%"
          height="auto"
          aria-hidden="true"
          style={{ display: 'block', margin: '0 -8px 4px', width: 'calc(100% + 16px)' }}
        >
          {/* Cottage plaster wall */}
          <rect x="0" y="0" width="360" height="58" fill="#efe4d2" />
          <rect x="0" y="0" width="360" height="10" fill="#b88463" />

          {/* Left cottage window */}
          <rect x="44" y="18" width="46" height="28" rx="4" fill="#9bc2cf" stroke="#7d5c44" strokeWidth="3" />
          <line x1="67" y1="18" x2="67" y2="46" stroke="#7d5c44" strokeWidth="2" />
          <line x1="44" y1="32" x2="90" y2="32" stroke="#7d5c44" strokeWidth="2" />
          <rect x="40" y="44" width="54" height="6" rx="2" fill="#8f6244" />

          {/* Right cottage window */}
          <rect x="270" y="18" width="46" height="28" rx="4" fill="#9bc2cf" stroke="#7d5c44" strokeWidth="3" />
          <line x1="293" y1="18" x2="293" y2="46" stroke="#7d5c44" strokeWidth="2" />
          <line x1="270" y1="32" x2="316" y2="32" stroke="#7d5c44" strokeWidth="2" />
          <rect x="266" y="44" width="54" height="6" rx="2" fill="#8f6244" />

          {/* Center wooden cottage door */}
          <path
            d="M158 58 V24 A22 22 0 0 1 202 24 V58 Z"
            fill="#a6724f"
            stroke="#6e4931"
            strokeWidth="3"
          />
          <circle cx="194" cy="40" r="2.5" fill="#f3d8a4" />
          {/* Little wreath on door */}
          <circle cx="180" cy="28" r="7" fill="none" stroke="#6d9b58" strokeWidth="3.5" />
          <circle cx="177" cy="25" r="1.5" fill="#e89bb0" />
          <circle cx="184" cy="29" r="1.5" fill="#f5c66b" />

          {/* Doorstep */}
          <rect x="150" y="56" width="60" height="8" rx="3" fill="#cfc5b7" stroke="#9e9282" strokeWidth="1.5" />

          {/* Left & right low stone walls */}
          <rect x="0" y="48" width="112" height="20" rx="5" fill="#c7bdb0" stroke="#918576" strokeWidth="2" />
          <rect x="248" y="48" width="112" height="20" rx="5" fill="#c7bdb0" stroke="#918576" strokeWidth="2" />

          {/* Potted flowers beside the door */}
          <path d="M132 62 H146 L144 72 H134 Z" fill="#c77d56" />
          <circle cx="139" cy="56" r="7" fill="#77a662" />
          <circle cx="137" cy="54" r="2" fill="#fffdf7" />
          <circle cx="142" cy="57" r="2" fill="#fffdf7" />

          <path d="M214 62 H228 L226 72 H216 Z" fill="#c77d56" />
          <circle cx="221" cy="56" r="7" fill="#77a662" />
          <circle cx="219" cy="55" r="2" fill="#f9d8e2" />
          <circle cx="224" cy="57" r="2" fill="#f9d8e2" />

          {/* Stepping stones leading from cottage door to heart */}
          <ellipse cx="180" cy="76" rx="14" ry="5" fill="#d9d0c3" stroke="#a69a8a" strokeWidth="1.2" />
          <ellipse cx="174" cy="87" rx="12" ry="4.5" fill="#d2c8ba" stroke="#a69a8a" strokeWidth="1.2" />
        </svg>

        {/* Ambient butterflies & wildflowers (inline SVG overlay) */}
        <svg
          viewBox="0 0 360 320"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: '78px 0 0 0',
            width: '100%',
            height: 'calc(100% - 78px)',
            pointerEvents: 'none',
            zIndex: 1
          }}
        >
          {/* Left butterfly */}
          <g transform="translate(46, 36) rotate(-14)">
            <ellipse cx="-5" cy="0" rx="5" ry="3.5" fill="#f7c85c" />
            <ellipse cx="5" cy="0" rx="5" ry="3.5" fill="#f7c85c" />
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#6e4b2a" strokeWidth="1.2" />
          </g>
          {/* Right butterfly */}
          <g transform="translate(314, 198) rotate(12)">
            <ellipse cx="-5" cy="0" rx="5" ry="3.5" fill="#8ccbf0" />
            <ellipse cx="5" cy="0" rx="5" ry="3.5" fill="#8ccbf0" />
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#3c5e78" strokeWidth="1.2" />
          </g>
          {/* Corner wildflowers */}
          <circle cx="28" cy="242" r="3" fill="#fffdf7" />
          <circle cx="38" cy="252" r="2.5" fill="#f7d1dc" />
          <circle cx="332" cy="54" r="3" fill="#fffdf7" />
          <circle cx="322" cy="64" r="2.5" fill="#f7d1dc" />
          <circle cx="318" cy="272" r="3" fill="#fffdf7" />
          <circle cx="48" cy="278" r="2.5" fill="#f7e3a1" />
        </svg>

        {/* Pointed-tip Heart Soil Bed */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 5,
            position: 'relative',
            zIndex: 2,
            marginTop: 6
          }}
        >
          {heartRows.map((row, ri) => (
            <div
              key={ri}
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 5
              }}
            >
              {row.map((slot) => {
                const entry = entriesMap[slot.dateKey];
                const isFuture = slot.dateKey > todayKey;
                const isToday = slot.dateKey === todayKey;
                const mood = entry
                  ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                  : null;

                return (
                  <React.Fragment key={slot.dateKey}>
                    <button
                      type="button"
                      onClick={() => handleSpotClick(slot.dateKey)}
                      aria-label={`${slot.dateKey}${entry ? ' entry' : ' empty'}`}
                      title={entry?.caption || slot.dateKey}
                      style={{
                        position: 'relative',
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        border: isToday
                          ? '2px solid #fffaf5'
                          : '1.5px solid #6f4930',
                        background: entry
                          ? 'radial-gradient(circle at 50% 45%, #a87550 0%, #805436 100%)'
                          : 'radial-gradient(circle at 50% 45%, #be916b 0%, #9b6e4c 100%)',
                        boxShadow: isToday
                          ? '0 0 0 2px rgba(122, 74, 120, 0.48), inset 0 2px 5px rgba(58, 36, 20, 0.28)'
                          : 'inset 0 2px 5px rgba(58, 36, 20, 0.34), 0 1px 0 rgba(255,255,255,0.2)',
                        padding: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        opacity: isFuture ? 0.65 : 1,
                        overflow: 'visible',
                        flexShrink: 0
                      }}
                    >
                      {entry && mood ? (
                        <div
                          style={{
                            transform: 'translateY(-4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Flower
                            type={mood.flower}
                            color={mood.color}
                            size={29}
                            withStem
                            stemHeight={13}
                            sway
                          />
                        </div>
                      ) : (
                        <span
                          style={{
                            width: 14,
                            height: 7,
                            borderRadius: 999,
                            background: 'rgba(68, 43, 25, 0.32)',
                            marginBottom: 2
                          }}
                        />
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 2,
                          right: 4,
                          fontSize: 9,
                          fontWeight: 700,
                          color: '#fffaf5',
                          textShadow: '0 1px 2px rgba(42, 26, 15, 0.78)',
                          lineHeight: 1
                        }}
                      >
                        {slot.day}
                      </span>
                    </button>
                    {slot.gapAfter && <div style={{ width: 22 }} aria-hidden="true" />}
                  </React.Fragment>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom stepping stones & corner stone walls */}
        <svg
          viewBox="0 0 360 40"
          width="100%"
          height="auto"
          aria-hidden="true"
          style={{ display: 'block', margin: '10px -8px -18px', width: 'calc(100% + 16px)' }}
        >
          <ellipse cx="180" cy="10" rx="14" ry="5" fill="#d9d0c3" stroke="#a69a8a" strokeWidth="1.2" />
          <ellipse cx="166" cy="24" rx="13" ry="5" fill="#d2c8ba" stroke="#a69a8a" strokeWidth="1.2" />
          <rect x="0" y="20" width="96" height="20" rx="5" fill="#c7bdb0" stroke="#918576" strokeWidth="2" />
          <rect x="264" y="20" width="96" height="20" rx="5" fill="#c7bdb0" stroke="#918576" strokeWidth="2" />
        </svg>
      </div>
    </section>
  );
};
