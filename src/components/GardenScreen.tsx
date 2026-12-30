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

// Exact coordinate-mapped slots inside the heart, tailored per month length
// so there are NEVER any leftover marks, holes, or dashed boxes.
const getHeartLayout = (daysInMonth: number): Array<{ row: number; col: number }> => {
  // Base heart matrix layout
  // r0:   . 1 1 . 1 1 .
  // r1:   1 1 1 1 1 1 1
  // r2:   1 1 1 1 1 1 1
  // r3:   1 1 1 1 1 1 1
  // r4:   . 1 1 1 1 1 .
  // r5:   . . 1 1 1 . .
  // r6:   . . . 1 . . .
  const fullHeartSlots = [
    { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 4 }, { row: 0, col: 5 },
    { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 }, { row: 1, col: 5 }, { row: 1, col: 6 },
    { row: 2, col: 0 }, { row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 }, { row: 2, col: 4 }, { row: 2, col: 5 }, { row: 2, col: 6 },
    { row: 3, col: 0 }, { row: 3, col: 1 }, { row: 3, col: 2 }, { row: 3, col: 3 }, { row: 3, col: 4 }, { row: 3, col: 5 }, { row: 3, col: 6 },
    { row: 4, col: 1 }, { row: 4, col: 2 }, { row: 4, col: 3 }, { row: 4, col: 4 }, { row: 4, col: 5 },
    { row: 5, col: 2 }, { row: 5, col: 3 }, { row: 5, col: 4 },
    { row: 6, col: 3 }
  ];

  if (daysInMonth === 31) {
    // 31 slots: drop r5 center-left/right to keep perfect 31-slot pointed heart
    return [
      ...fullHeartSlots.slice(0, 25), // rows 0 to 3 plus first 4 of row 4
      { row: 4, col: 5 },
      { row: 5, col: 3 }, // single centered row 5
      { row: 6, col: 3 }  // pointed tip
    ].slice(0, 31);
  }

  if (daysInMonth === 30) {
    // 30 slots: rows 0-3 (25) + row 4 (4) + row 5 (1 tip)
    return [
      ...fullHeartSlots.slice(0, 25),
      { row: 4, col: 1 }, { row: 4, col: 2 }, { row: 4, col: 4 }, { row: 4, col: 5 },
      { row: 5, col: 3 }
    ];
  }

  if (daysInMonth === 29) {
    // 29 slots: rows 0-3 (25) + row 4 (3) + row 5 (1 tip)
    return [
      ...fullHeartSlots.slice(0, 25),
      { row: 4, col: 2 }, { row: 4, col: 3 }, { row: 4, col: 4 },
      { row: 5, col: 3 }
    ];
  }

  // 28 days: row 0 (4), row 1 (7), row 2 (7), row 3 (6), row 4 (3), row 5 (1 tip)
  return [
    { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 4 }, { row: 0, col: 5 },
    { row: 1, col: 0 }, { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 }, { row: 1, col: 5 }, { row: 1, col: 6 },
    { row: 2, col: 0 }, { row: 2, col: 1 }, { row: 2, col: 2 }, { row: 2, col: 3 }, { row: 2, col: 4 }, { row: 2, col: 5 }, { row: 2, col: 6 },
    { row: 3, col: 1 }, { row: 3, col: 2 }, { row: 3, col: 3 }, { row: 3, col: 4 }, { row: 3, col: 5 }, { row: 3, col: 6 },
    { row: 4, col: 2 }, { row: 4, col: 3 }, { row: 4, col: 4 },
    { row: 5, col: 3 }
  ];
};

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

  // Create exact pointed heart plots matching the number of days in the month
  const heartPlots = useMemo(() => {
    const layout = getHeartLayout(daysInMonth);
    return layout.map((pos, index) => {
      const dayNum = index + 1;
      const dt = new Date(viewYear, viewMonth, dayNum);
      const dateKey = formatDateKey(dt);
      return {
        day: dayNum,
        dateKey,
        row: pos.row,
        col: pos.col
      };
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

      {/* Cozy Courtyard Canvas */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '9 / 16',
          borderRadius: 22,
          backgroundImage: 'url("./courtyard-bg.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow:
            'inset 0 2px 10px rgba(74, 59, 48, 0.14), 0 8px 22px rgba(74, 59, 48, 0.14)',
          border: '3px solid #d9cbb8',
          overflow: 'hidden'
        }}
      >
        {/* Interactive Pointed Heart Grid Overlay */}
        <div
          style={{
            position: 'absolute',
            top: '35.5%', // Centered right on the heart soil bed in the artwork
            left: '50%',
            transform: 'translateX(-50%)',
            width: '92%',
            display: 'grid',
            gridTemplateRows: 'repeat(7, 1fr)',
            gap: '1.2%',
            aspectRatio: '7 / 6.8'
          }}
        >
          {Array.from({ length: 7 }).map((_, r) => {
            const rowPlots = heartPlots.filter((p) => p.row === r);
            return (
              <div
                key={r}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: '1.2%',
                  height: '100%'
                }}
              >
                {Array.from({ length: 7 }).map((_, c) => {
                  const plot = rowPlots.find((p) => p.col === c);
                  if (!plot) {
                    return <div key={`empty-${r}-${c}`} />;
                  }

                  const entry = entriesMap[plot.dateKey];
                  const isFuture = plot.dateKey > todayKey;
                  const isToday = plot.dateKey === todayKey;
                  const mood = entry
                    ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                    : null;

                  return (
                    <button
                      key={plot.dateKey}
                      type="button"
                      onClick={() => handleSpotClick(plot.dateKey)}
                      aria-label={`${plot.dateKey}${entry ? ' entry' : ' empty'}`}
                      title={entry?.caption || plot.dateKey}
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        border: isToday
                          ? '2px solid #fffaf5'
                          : '1px solid transparent',
                        borderRadius: 8,
                        background: isToday
                          ? 'rgba(255, 255, 255, 0.12)'
                          : 'transparent',
                        boxShadow: isToday
                          ? '0 0 0 2px rgba(122, 74, 120, 0.45)'
                          : 'none',
                        padding: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        opacity: isFuture ? 0.65 : 1,
                        overflow: 'visible'
                      }}
                    >
                      {entry && mood ? (
                        <div
                          style={{
                            transform: 'translateY(-14%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Flower
                            type={mood.flower}
                            color={mood.color}
                            size={28}
                            withStem
                            stemHeight={12}
                            sway
                          />
                        </div>
                      ) : (
                        <span
                          style={{
                            width: 10,
                            height: 5,
                            borderRadius: 999,
                            background: 'rgba(68, 43, 25, 0.15)',
                            marginBottom: 2
                          }}
                        />
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '4%',
                          right: '6%',
                          fontSize: 9,
                          fontWeight: 700,
                          color: '#fffaf5',
                          textShadow: '0 1px 2px rgba(42, 26, 15, 0.85)',
                          lineHeight: 1
                        }}
                      >
                        {plot.day}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
