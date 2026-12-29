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
  const firstDayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Mon=0..Sun=6

  const weeks = useMemo(() => {
    const slots: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < firstDayOffset; i++) {
      slots.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      slots.push({ day: d, dateKey: formatDateKey(dt) });
    }
    while (slots.length % 7 !== 0) {
      slots.push({ day: null, dateKey: null });
    }
    const grouped: Array<typeof slots> = [];
    for (let i = 0; i < slots.length; i += 7) {
      grouped.push(slots.slice(i, i + 7));
    }
    return grouped;
  }, [viewYear, viewMonth, daysInMonth, firstDayOffset]);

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
          <button type="button" className="arrow-btn" onClick={goPrevMonth} aria-label="Previous month">
            ‹
          </button>
          <button type="button" className="arrow-btn" onClick={goNextMonth} aria-label="Next month">
            ›
          </button>
        </div>
      </div>

      {notice && (
        <p className="subtitle" style={{ marginTop: 0, marginBottom: 12 }}>
          {notice}
        </p>
      )}

      <div className="garden-beds">
        {weeks.map((week, wi) => (
          <div className="flower-bed" key={wi}>
            <div className="bed-sky">
              {week.map((slot, si) => {
                if (!slot.day || !slot.dateKey) {
                  return <div className="bed-spot empty" key={si} />;
                }
                const entry = entriesMap[slot.dateKey];
                const isFuture = slot.dateKey > todayKey;
                const mood = entry
                  ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                  : null;

                return (
                  <button
                    key={slot.dateKey}
                    type="button"
                    className={`bed-spot ${isFuture ? 'future' : ''}`}
                    onClick={() => handleSpotClick(slot.dateKey!)}
                    aria-label={`${slot.dateKey}${entry ? ' entry' : ' empty'}`}
                  >
                    {entry && mood ? (
                      <div className="bed-flower-wrap">
                        <Flower
                          type={mood.flower}
                          color={mood.color}
                          size={38}
                          withStem
                          stemHeight={26}
                          sway
                        />
                      </div>
                    ) : (
                      <div className="mini-mound" />
                    )}
                    <span className="spot-day">{slot.day}</span>
                  </button>
                );
              })}
            </div>
            <div className="bed-soil" />
          </div>
        ))}
      </div>
    </section>
  );
};
