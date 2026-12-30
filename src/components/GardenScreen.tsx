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

// 7-column heart mask with 31 tilled soil plots (matching days 1..31 of a month)
// 1 = plot, 0 = grass
const HEART_MASK: number[][] = [
  [0, 1, 1, 0, 1, 1, 0], // 4
  [1, 1, 1, 1, 1, 1, 1], // 7 (total 11)
  [1, 1, 1, 1, 1, 1, 1], // 7 (total 18)
  [0, 1, 1, 1, 1, 1, 0], // 5 (total 23)
  [0, 0, 1, 1, 1, 0, 0], // 3 (total 26)
  [0, 0, 1, 1, 1, 0, 0], // 3 (total 29)
  [0, 0, 0, 1, 1, 0, 0]  // 2 (total 31)
];

// Slightly softer classic heart silhouette for 28-31 day months:
const HEART_ROWS: number[][] = [
  [0, 1, 1, 0, 1, 1, 0], // 4  -> days 1-4
  [1, 1, 1, 1, 1, 1, 1], // 7  -> days 5-11
  [1, 1, 1, 1, 1, 1, 1], // 7  -> days 12-18
  [1, 1, 1, 1, 1, 1, 1], // 7  -> days 19-25
  [0, 1, 1, 1, 1, 1, 0], // 5  -> days 26-30
  [0, 0, 0, 1, 0, 0, 0]  // 1  -> day 31
];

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
  const [watering, setWatering] = useState(false);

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

  // Map days 1..daysInMonth onto the heart grid slots in reading order
  const heartGrid = useMemo(() => {
    let dayCounter = 1;
    const rows = HEART_ROWS.map((row) =>
      row.map((cell) => {
        if (cell === 0) return { active: false, day: null as number | null, dateKey: null as string | null };
        if (dayCounter > daysInMonth) {
          return { active: true, day: null, dateKey: null };
        }
        const day = dayCounter++;
        const dt = new Date(viewYear, viewMonth, day);
        return { active: true, day, dateKey: formatDateKey(dt) };
      })
    );
    // Keep unused HEART_MASK out of TS warnings if unused
    void HEART_MASK;
    return rows;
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

  const handleWaterGarden = () => {
    if (watering) return;
    setWatering(true);
    setNotice('Watering your heart garden…');
    window.setTimeout(() => {
      setWatering(false);
      setNotice('');
    }, 2400);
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

      {/* Heart Courtyard Canvas */}
      <div
        style={{
          position: 'relative',
          borderRadius: 22,
          padding: '22px 10px 26px',
          background:
            'radial-gradient(circle at 20% 15%, #cbe6b1 0%, #b1d898 55%, #9ec885 100%)',
          boxShadow:
            'inset 0 2px 10px rgba(74, 59, 48, 0.12), 0 8px 22px rgba(74, 59, 48, 0.12)',
          border: '3px solid #d9cbb8',
          overflow: 'hidden'
        }}
      >
        {/* Decorative top stepping stones */}
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            marginBottom: 8
          }}
        >
          <div style={{ display: 'flex', gap: 18 }}>
            <span
              style={{
                width: 24,
                height: 11,
                borderRadius: 999,
                background: '#d6cdc0',
                boxShadow: 'inset 0 -2px 0 rgba(74,59,48,0.16)'
              }}
            />
            <span
              style={{
                width: 20,
                height: 10,
                borderRadius: 999,
                background: '#dfd6c8',
                boxShadow: 'inset 0 -2px 0 rgba(74,59,48,0.14)'
              }}
            />
          </div>
        </div>

        {/* Low corner stone walls */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 58,
            height: 18,
            background:
              'linear-gradient(180deg, #cdc4b6 0%, #a99e90 100%)',
            borderBottomRightRadius: 10,
            boxShadow: '0 2px 4px rgba(74,59,48,0.18)'
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: 58,
            height: 18,
            background:
              'linear-gradient(180deg, #cdc4b6 0%, #a99e90 100%)',
            borderBottomLeftRadius: 10,
            boxShadow: '0 2px 4px rgba(74,59,48,0.18)'
          }}
        />

        {/* Rain sparkle overlay when watering */}
        {watering && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 10,
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.85) 2px, transparent 3px), radial-gradient(circle, rgba(186,230,253,0.9) 2px, transparent 3px)',
              backgroundSize: '42px 42px, 60px 60px',
              backgroundPosition: '10px 8px, 26px 22px',
              opacity: 0.75
            }}
          />
        )}

        {/* Heart-shaped soil plot grid */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            position: 'relative',
            zIndex: 2
          }}
        >
          {heartGrid.map((row, ri) => (
            <div
              key={ri}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 5,
                alignItems: 'center'
              }}
            >
              {row.map((slot, si) => {
                if (!slot.active) {
                  return <div key={`grass-${ri}-${si}`} style={{ aspectRatio: '1 / 1' }} />;
                }

                if (!slot.day || !slot.dateKey) {
                  return (
                    <div
                      key={`empty-${ri}-${si}`}
                      style={{
                        aspectRatio: '1 / 1',
                        borderRadius: 10,
                        background: 'rgba(130, 89, 59, 0.25)',
                        border: '1px dashed rgba(94, 62, 40, 0.3)'
                      }}
                    />
                  );
                }

                const entry = entriesMap[slot.dateKey];
                const isFuture = slot.dateKey > todayKey;
                const isToday = slot.dateKey === todayKey;
                const mood = entry
                  ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                  : null;

                return (
                  <button
                    key={slot.dateKey}
                    type="button"
                    onClick={() => handleSpotClick(slot.dateKey!)}
                    aria-label={`${slot.dateKey}${entry ? ' entry' : ' empty'}`}
                    title={entry?.caption || slot.dateKey}
                    style={{
                      position: 'relative',
                      aspectRatio: '1 / 1',
                      borderRadius: 10,
                      border: isToday
                        ? '2px solid #fffaf5'
                        : '1.5px solid #754e34',
                      background: entry
                        ? 'linear-gradient(180deg, #9b6c4a 0%, #7d5336 100%)'
                        : 'linear-gradient(180deg, #b58863 0%, #996d4b 100%)',
                      boxShadow: isToday
                        ? '0 0 0 2px rgba(122, 74, 120, 0.45), inset 0 2px 4px rgba(58, 36, 20, 0.28)'
                        : 'inset 0 2px 4px rgba(58, 36, 20, 0.32)',
                      padding: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      opacity: isFuture ? 0.62 : 1,
                      overflow: 'visible'
                    }}
                  >
                    {entry && mood ? (
                      <div
                        className={watering ? 'sway-animate' : undefined}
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
                          size={30}
                          withStem
                          stemHeight={14}
                          sway
                        />
                      </div>
                    ) : (
                      <span
                        style={{
                          width: 12,
                          height: 6,
                          borderRadius: 999,
                          background: 'rgba(68, 43, 25, 0.35)',
                          marginBottom: 2
                        }}
                      />
                    )}
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 1,
                        right: 3,
                        fontSize: 9,
                        fontWeight: 700,
                        color: '#fffaf5',
                        textShadow: '0 1px 2px rgba(42, 26, 15, 0.7)',
                        lineHeight: 1
                      }}
                    >
                      {slot.day}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom stepping stone & Water Garden pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
            padding: '0 4px',
            position: 'relative',
            zIndex: 3
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 26,
              height: 11,
              borderRadius: 999,
              background: '#d6cdc0',
              boxShadow: 'inset 0 -2px 0 rgba(74,59,48,0.16)'
            }}
          />
          <button
            type="button"
            onClick={handleWaterGarden}
            style={{
              border: '1.5px solid #e2d4c2',
              borderRadius: 999,
              background: '#fffaf5',
              color: '#4a3b30',
              fontSize: 12,
              fontWeight: 700,
              padding: '7px 14px',
              cursor: 'pointer',
              boxShadow: '0 4px 10px rgba(74, 59, 48, 0.14)'
            }}
          >
            {watering ? 'Watering…' : 'Water Garden'}
          </button>
        </div>
      </div>
    </section>
  );
};
