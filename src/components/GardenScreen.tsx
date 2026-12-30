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

const SLOT_SIZE = 7.9; // % of container width

// Soil segments (y is % of height; left and right are % of width)
const SOIL_SEGMENTS = [
  { y: 50.6, left: 18.6, right: 38.1 }, // row 1, left lobe
  { y: 50.6, left: 61.6, right: 80.9 }, // row 1, right lobe
  { y: 55.2, left: 12.8, right: 87.1 }, // row 2
  { y: 59.9, left: 13.2, right: 86.7 }, // row 3
  { y: 64.5, left: 21.4, right: 78.4 }, // row 4
  { y: 69.2, left: 29.7, right: 70.0 }, // row 5
  { y: 73.8, left: 38.4, right: 61.4 }  // row 6, bottom tip
];

// Dates per segment, in order, for each month length
const getSegmentCounts = (daysInMonth: number): number[] => {
  if (daysInMonth === 31) return [2, 2, 7, 7, 7, 5, 1];
  if (daysInMonth === 30) return [2, 2, 7, 7, 7, 4, 1];
  if (daysInMonth === 29) return [2, 2, 7, 7, 7, 3, 1];
  return [2, 2, 7, 7, 6, 3, 1]; // 28 days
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

  const heartPlots = useMemo(() => {
    const counts = getSegmentCounts(daysInMonth);
    const plots: Array<{
      day: number;
      dateKey: string;
      x: number;
      y: number;
    }> = [];

    let dayCounter = 1;
    SOIL_SEGMENTS.forEach((seg, segIdx) => {
      const n = counts[segIdx];
      const pitch =
        n > 1
          ? Math.min((seg.right - seg.left - SLOT_SIZE) / (n - 1), SLOT_SIZE * 1.25)
          : 0;
      const firstX = (seg.left + seg.right) / 2 - (pitch * (n - 1)) / 2;

      for (let k = 0; k < n; k++) {
        if (dayCounter > daysInMonth) break;
        const dt = new Date(viewYear, viewMonth, dayCounter);
        plots.push({
          day: dayCounter,
          dateKey: formatDateKey(dt),
          x: firstX + k * pitch,
          y: seg.y
        });
        dayCounter++;
      }
    });

    return plots;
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

      {/* Cozy Courtyard Canvas (exact 9:16 with no padding) */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '9 / 16',
          padding: 0,
          borderRadius: 22,
          backgroundColor: '#f6e8ea',
          boxShadow:
            'inset 0 2px 10px rgba(74, 59, 48, 0.14), 0 8px 22px rgba(74, 59, 48, 0.14)',
          border: '3px solid #d9cbb8',
          overflow: 'hidden',
          boxSizing: 'border-box'
        }}
      >
        <img
          src={`${import.meta.env.BASE_URL}courtyard-bg.webp`}
          alt="Garden courtyard"
          loading="eager"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            pointerEvents: 'none'
          }}
        />

        {/* Absolutely positioned square slots centered on (x, y) */}
        {heartPlots.map((plot) => {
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
                position: 'absolute',
                left: `${plot.x}%`,
                top: `${plot.y}%`,
                width: `${SLOT_SIZE}%`,
                aspectRatio: '1',
                transform: 'translate(-50%, -50%)',
                padding: 0,
                minWidth: 0,
                boxSizing: 'border-box',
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
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                opacity: isFuture ? 0.65 : 1,
                overflow: 'hidden'
              }}
            >
              {entry && mood ? (
                <div
                  style={{
                    width: '88%',
                    height: '88%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none'
                  }}
                >
                  <Flower
                    type={mood.flower}
                    color={mood.color}
                    size={22}
                    withStem={false}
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
                    pointerEvents: 'none'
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
                  textShadow: '0 1px 2px rgba(42, 26, 15, 0.9)',
                  lineHeight: 1,
                  zIndex: 2,
                  pointerEvents: 'none'
                }}
              >
                {plot.day}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
