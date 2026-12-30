import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getAllEntries } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  formatDateKey
} from '../types';
import { Flower } from './Flower';

type RecapRange = 'week' | 'month' | 'year' | 'custom';

const STORY_DURATION_MS = 3500;

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface RecapScreenProps {
  moods: Mood[];
  refreshTick: number;
  onSelectDate: (dateKey: string) => void;
}

const scrapbookCardStyle: React.CSSProperties = {
  backgroundColor: '#fffdf7',
  border: '1px solid #e6dfd3',
  borderRadius: 12,
  padding: '14px 10px 12px',
  boxShadow: '0 4px 14px rgba(74, 59, 48, 0.06)',
  marginBottom: 14
};

const stampFrameStyle: React.CSSProperties = {
  background: '#fffdf8',
  padding: 3,
  borderRadius: 2,
  boxShadow: '0 1px 4px rgba(74, 59, 48, 0.18)',
  backgroundImage:
    'radial-gradient(circle at 0 4px, transparent 1.6px, #fffdf8 1.8px)',
  border: '1px dashed rgba(180, 165, 145, 0.55)',
  position: 'relative',
  display: 'inline-block',
  width: '100%',
  aspectRatio: '1 / 1',
  overflow: 'hidden'
};

export const RecapScreen: React.FC<RecapScreenProps> = ({
  moods,
  refreshTick,
  onSelectDate
}) => {
  const today = useMemo(() => new Date(), []);
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const [range, setRange] = useState<RecapRange>('year');
  const [customStart, setCustomStart] = useState<string>(
    formatDateKey(new Date(currentYear, currentMonth, 1))
  );
  const [customEnd, setCustomEnd] = useState<string>(formatDateKey(today));
  const [entries, setEntries] = useState<DiaryEntry[]>([]);

  // Story / timelapse player state
  const [storyOpen, setStoryOpen] = useState(false);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyProgress, setStoryProgress] = useState(0); // 0 to 1
  const [isPaused, setIsPaused] = useState(false);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  useEffect(() => {
    getAllEntries().then((list) => {
      setEntries(list.sort((a, b) => a.date.localeCompare(b.date)));
    });
  }, [refreshTick]);

  const entryMap = useMemo(() => {
    const map = new Map<string, DiaryEntry>();
    entries.forEach((e) => map.set(e.date, e));
    return map;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (range === 'year') {
      const prefix = `${currentYear}-`;
      return entries.filter((e) => e.date.startsWith(prefix));
    }
    if (range === 'month') {
      const prefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-`;
      return entries.filter((e) => e.date.startsWith(prefix));
    }
    if (range === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      const startKey = formatDateKey(start);
      const endKey = formatDateKey(today);
      return entries.filter((e) => e.date >= startKey && e.date <= endKey);
    }
    return entries.filter((e) => e.date >= customStart && e.date <= customEnd);
  }, [entries, range, currentYear, currentMonth, today, customStart, customEnd]);

  // Reset elapsed when slide changes
  useEffect(() => {
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setStoryProgress(0);
  }, [storyIndex, storyOpen]);

  // Auto-advance timer like Instagram Stories / WhatsApp Status
  useEffect(() => {
    if (!storyOpen || isPaused || filteredEntries.length === 0) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;
      elapsedRef.current += delta;

      const pct = Math.min(elapsedRef.current / STORY_DURATION_MS, 1);
      setStoryProgress(pct);

      if (pct >= 1) {
        if (storyIndex + 1 < filteredEntries.length) {
          setStoryIndex((idx) => idx + 1);
        } else {
          setStoryOpen(false);
          setStoryIndex(0);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [storyOpen, isPaused, storyIndex, filteredEntries.length]);

  const openStory = (startAt = 0) => {
    if (filteredEntries.length === 0) return;
    setStoryIndex(startAt);
    setIsPaused(false);
    setStoryOpen(true);
  };

  const goPrevStory = () => {
    setStoryIndex((idx) => (idx > 0 ? idx - 1 : 0));
    elapsedRef.current = 0;
    setStoryProgress(0);
  };

  const goNextStory = () => {
    if (storyIndex + 1 < filteredEntries.length) {
      setStoryIndex((idx) => idx + 1);
    } else {
      setStoryOpen(false);
      setStoryIndex(0);
    }
  };

  const weekDays = useMemo(() => {
    const days: { dateKey: string; dayName: string; dayNum: number; entry?: DiaryEntry }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = formatDateKey(d);
      days.push({
        dateKey: key,
        dayName: WEEKDAY_LABELS[d.getDay()],
        dayNum: d.getDate(),
        entry: entryMap.get(key)
      });
    }
    return days;
  }, [today, entryMap]);

  const monthCalendarCells = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const cells: ({ dayNum: number; dateKey: string; entry?: DiaryEntry } | null)[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        dayNum: day,
        dateKey: key,
        entry: entryMap.get(key)
      });
    }
    return cells;
  }, [currentYear, currentMonth, entryMap]);

  const customDays = useMemo(() => {
    if (!customStart || !customEnd || customStart > customEnd) return [];
    const list: { dateKey: string; label: string; entry?: DiaryEntry }[] = [];
    const [sy, sm, sd] = customStart.split('-').map(Number);
    const [ey, em, ed] = customEnd.split('-').map(Number);
    const cursor = new Date(sy, sm - 1, sd);
    const end = new Date(ey, em - 1, ed);
    let guard = 0;
    while (cursor <= end && guard < 366) {
      const key = formatDateKey(cursor);
      list.push({
        dateKey: key,
        label: `${cursor.getDate()} ${MONTH_LABELS[cursor.getMonth()]}`,
        entry: entryMap.get(key)
      });
      cursor.setDate(cursor.getDate() + 1);
      guard++;
    }
    return list;
  }, [customStart, customEnd, entryMap]);

  const moodCounts = useMemo(() => {
    const counts = new Map<string, number>();
    filteredEntries.forEach((e) => {
      const key = e.moodId ?? 'default-daisy';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([id, count]) => ({
        mood: moods.find((m) => m.id === id) ?? DEFAULT_DAISY_MOOD,
        count
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredEntries, moods]);

  const starredEntries = useMemo(
    () => filteredEntries.filter((e) => e.starred),
    [filteredEntries]
  );

  const monthEntries = useMemo(() => {
    return MONTH_LABELS.map((_, idx) => {
      const prefix = `${currentYear}-${String(idx + 1).padStart(2, '0')}-`;
      return entries.filter((e) => e.date.startsWith(prefix));
    });
  }, [entries, currentYear]);

  const activeStory = storyOpen ? filteredEntries[storyIndex] : null;
  const activeMood = activeStory
    ? moods.find((m) => m.id === activeStory.moodId) ?? DEFAULT_DAISY_MOOD
    : null;

  return (
    <section>
      <h1 className="heading">
        {range === 'year'
          ? `${currentYear} scrapbook`
          : range === 'month'
            ? `${MONTH_LABELS[currentMonth]} scrapbook`
            : range === 'week'
              ? 'Your week in stamps'
              : 'Custom scrapbook'}
      </h1>
      <p className="subtitle">
        {range === 'year'
          ? `${currentYear}, month by month`
          : `${filteredEntries.length} ${filteredEntries.length === 1 ? 'memory' : 'memories'} in this range`}
      </p>

      <div className="recap-pills">
        {(['week', 'month', 'year', 'custom'] as RecapRange[]).map((r) => (
          <button
            key={r}
            type="button"
            className={`recap-pill ${range === r ? 'active' : ''}`}
            onClick={() => {
              setRange(r);
              setStoryOpen(false);
            }}
          >
            {r.charAt(0).toUpperCase() + r.slice(1)}
          </button>
        ))}
      </div>

      {filteredEntries.length > 0 && (
        <button
          type="button"
          className="btn-save-image"
          style={{ marginBottom: 14 }}
          onClick={() => openStory(0)}
        >
          ▶ Play recap story ({filteredEntries.length})
        </button>
      )}

      {range === 'custom' && (
        <div className="settings-card" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="date"
            className="text-input"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
          />
          <span>to</span>
          <input
            type="date"
            className="text-input"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
          />
        </div>
      )}

      {range === 'month' ? (
        <div style={scrapbookCardStyle}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              padding: '0 4px 8px',
              borderBottom: '1px solid #ece5d9',
              marginBottom: 6
            }}
          >
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontStyle: 'italic',
                fontSize: 22,
                color: '#4a3b30',
                letterSpacing: 1
              }}
            >
              {String(currentMonth + 1).padStart(2, '0')}
            </span>
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontSize: 12,
                color: '#8f8172'
              }}
            >
              {MONTH_LABELS[currentMonth]} {currentYear}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              textAlign: 'center',
              marginBottom: 4
            }}
          >
            {WEEKDAY_LABELS.map((d) => (
              <div
                key={d}
                style={{
                  fontFamily: 'Georgia, serif',
                  fontStyle: 'italic',
                  fontSize: 10,
                  color: '#8f8172',
                  padding: '2px 0'
                }}
              >
                {d}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              borderTop: '1px solid #efe9de',
              borderLeft: '1px solid #efe9de'
            }}
          >
            {monthCalendarCells.map((cell, idx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${idx}`}
                    style={{
                      aspectRatio: '1 / 1.08',
                      borderRight: '1px solid #efe9de',
                      borderBottom: '1px solid #efe9de',
                      backgroundColor: 'rgba(245, 240, 232, 0.35)'
                    }}
                  />
                );
              }

              const entry = cell.entry;
              const mood = entry
                ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                : null;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onSelectDate(cell.dateKey)}
                  title={entry?.caption || cell.dateKey}
                  style={{
                    aspectRatio: '1 / 1.08',
                    border: 'none',
                    borderRight: '1px solid #efe9de',
                    borderBottom: '1px solid #efe9de',
                    background: 'transparent',
                    padding: 3,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    position: 'relative'
                  }}
                >
                  {entry ? (
                    <div style={stampFrameStyle}>
                      <img
                        src={entry.photoPath}
                        alt={entry.caption || cell.dateKey}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                      {mood && (
                        <span
                          style={{
                            position: 'absolute',
                            right: 1,
                            bottom: 1,
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: mood.color,
                            border: '1.5px solid #fffdf8',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                          }}
                        />
                      )}
                    </div>
                  ) : (
                    <span
                      style={{
                        fontFamily: 'Georgia, serif',
                        fontSize: 10,
                        color: '#b0a596',
                        alignSelf: 'flex-start',
                        padding: '1px 2px'
                      }}
                    >
                      {cell.dayNum}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : range === 'week' ? (
        <div style={scrapbookCardStyle}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 6
            }}
          >
            {weekDays.map((day) => {
              const entry = day.entry;
              const mood = entry
                ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                : null;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => onSelectDate(day.dateKey)}
                  title={entry?.caption || day.dateKey}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'Georgia, serif',
                      fontStyle: 'italic',
                      fontSize: 10,
                      color: '#8f8172'
                    }}
                  >
                    {day.dayName}
                  </span>

                  {entry ? (
                    <div style={stampFrameStyle}>
                      <img
                        src={entry.photoPath}
                        alt={entry.caption || day.dateKey}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '1 / 1',
                        border: '1px dashed #dfd7c9',
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'Georgia, serif',
                        fontSize: 11,
                        color: '#b0a596'
                      }}
                    >
                      {day.dayNum}
                    </div>
                  )}

                  <div style={{ minHeight: 20, display: 'flex', alignItems: 'center' }}>
                    {mood ? (
                      <Flower type={mood.flower} color={mood.color} size={18} />
                    ) : (
                      <span style={{ fontSize: 9, color: '#c4bab0' }}>·</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : range === 'year' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 14 }}>
          {MONTH_LABELS.map((label, monthIdx) => {
            const firstDay = new Date(currentYear, monthIdx, 1).getDay();
            const daysInMonth = new Date(currentYear, monthIdx + 1, 0).getDate();
            const cells: ({ dayNum: number; dateKey: string; entry?: DiaryEntry } | null)[] = [];

            for (let i = 0; i < firstDay; i++) {
              cells.push(null);
            }
            for (let day = 1; day <= daysInMonth; day++) {
              const key = `${currentYear}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              cells.push({
                dayNum: day,
                dateKey: key,
                entry: entryMap.get(key)
              });
            }

            const count = monthEntries[monthIdx].length;

            return (
              <div key={label} style={{ ...scrapbookCardStyle, marginBottom: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    padding: '0 4px 8px',
                    borderBottom: '1px solid #ece5d9',
                    marginBottom: 6
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'Georgia, serif',
                      fontStyle: 'italic',
                      fontSize: 22,
                      color: '#4a3b30',
                      letterSpacing: 1
                    }}
                  >
                    {String(monthIdx + 1).padStart(2, '0')}
                  </span>
                  <span
                    style={{
                      fontFamily: 'Georgia, serif',
                      fontSize: 12,
                      color: '#8f8172'
                    }}
                  >
                    {label} {currentYear} · {count} {count === 1 ? 'stamp' : 'stamps'}
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    textAlign: 'center',
                    marginBottom: 4
                  }}
                >
                  {WEEKDAY_LABELS.map((d) => (
                    <div
                      key={d}
                      style={{
                        fontFamily: 'Georgia, serif',
                        fontStyle: 'italic',
                        fontSize: 10,
                        color: '#8f8172',
                        padding: '2px 0'
                      }}
                    >
                      {d}
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(7, 1fr)',
                    borderTop: '1px solid #efe9de',
                    borderLeft: '1px solid #efe9de'
                  }}
                >
                  {cells.map((cell, idx) => {
                    if (!cell) {
                      return (
                        <div
                          key={`empty-${monthIdx}-${idx}`}
                          style={{
                            aspectRatio: '1 / 1.08',
                            borderRight: '1px solid #efe9de',
                            borderBottom: '1px solid #efe9de',
                            backgroundColor: 'rgba(245, 240, 232, 0.35)'
                          }}
                        />
                      );
                    }

                    const entry = cell.entry;
                    const mood = entry
                      ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                      : null;

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => onSelectDate(cell.dateKey)}
                        title={entry?.caption || cell.dateKey}
                        style={{
                          aspectRatio: '1 / 1.08',
                          border: 'none',
                          borderRight: '1px solid #efe9de',
                          borderBottom: '1px solid #efe9de',
                          background: 'transparent',
                          padding: 3,
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-start',
                          position: 'relative'
                        }}
                      >
                        {entry ? (
                          <div style={stampFrameStyle}>
                            <img
                              src={entry.photoPath}
                              alt={entry.caption || cell.dateKey}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block'
                              }}
                            />
                            {mood && (
                              <span
                                style={{
                                  position: 'absolute',
                                  right: 1,
                                  bottom: 1,
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  backgroundColor: mood.color,
                                  border: '1.5px solid #fffdf8',
                                  boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                                }}
                              />
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              fontFamily: 'Georgia, serif',
                              fontSize: 10,
                              color: '#b0a596',
                              alignSelf: 'flex-start',
                              padding: '1px 2px'
                            }}
                          >
                            {cell.dayNum}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={scrapbookCardStyle}>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              padding: '0 4px 8px',
              borderBottom: '1px solid #ece5d9',
              marginBottom: 8
            }}
          >
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontStyle: 'italic',
                fontSize: 16,
                color: '#4a3b30'
              }}
            >
              {customStart} — {customEnd}
            </span>
            <span
              style={{
                fontFamily: 'Georgia, serif',
                fontSize: 12,
                color: '#8f8172'
              }}
            >
              {filteredEntries.length} stamps
            </span>
          </div>

          {customDays.length === 0 ? (
            <p className="subtitle" style={{ margin: '8px 4px', fontFamily: 'Georgia, serif' }}>
              Pick a valid start and end date to view your stamps.
            </p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                borderTop: '1px solid #efe9de',
                borderLeft: '1px solid #efe9de'
              }}
            >
              {customDays.map((day) => {
                const entry = day.entry;
                const mood = entry
                  ? moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD
                  : null;

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => onSelectDate(day.dateKey)}
                    title={entry?.caption || day.dateKey}
                    style={{
                      aspectRatio: '1 / 1.08',
                      border: 'none',
                      borderRight: '1px solid #efe9de',
                      borderBottom: '1px solid #efe9de',
                      background: 'transparent',
                      padding: 3,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      position: 'relative'
                    }}
                  >
                    {entry ? (
                      <div style={stampFrameStyle}>
                        <img
                          src={entry.photoPath}
                          alt={entry.caption || day.dateKey}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                        />
                        {mood && (
                          <span
                            style={{
                              position: 'absolute',
                              right: 1,
                              bottom: 1,
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              backgroundColor: mood.color,
                              border: '1.5px solid #fffdf8',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                            }}
                          />
                        )}
                      </div>
                    ) : (
                      <span
                        style={{
                          fontFamily: 'Georgia, serif',
                          fontSize: 9,
                          color: '#b0a596',
                          alignSelf: 'flex-start',
                          padding: '1px 2px'
                        }}
                      >
                        {day.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {moodCounts.length > 0 && (
        <div className="settings-card">
          <h2 className="card-title">Mood counts</h2>
          <div className="mood-count-list">
            {moodCounts.map(({ mood, count }) => (
              <div className="mood-count-chip" key={mood.id}>
                <Flower type={mood.flower} color={mood.color} size={22} />
                <span>{mood.name}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {starredEntries.length > 0 && (
        <div className="settings-card">
          <h2 className="card-title">Starred photos</h2>
          <div className="starred-grid">
            {starredEntries.map((entry) => (
              <button
                key={entry.date}
                type="button"
                className="starred-thumb"
                onClick={() => onSelectDate(entry.date)}
              >
                <img src={entry.photoPath} alt={entry.caption || entry.date} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Full-screen Story / Status Timelapse Viewer */}
      {storyOpen && activeStory && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: '#1a1412',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            userSelect: 'none',
            touchAction: 'manipulation'
          }}
        >
          {/* Progress bars */}
          <div
            style={{
              display: 'flex',
              gap: 4,
              padding: '12px 12px 8px',
              zIndex: 3
            }}
          >
            {filteredEntries.map((entry, idx) => {
              const fill =
                idx < storyIndex
                  ? 100
                  : idx === storyIndex
                    ? Math.round(storyProgress * 100)
                    : 0;
              return (
                <div
                  key={entry.date}
                  style={{
                    flex: 1,
                    height: 3,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255, 250, 245, 0.3)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${fill}%`,
                      height: '100%',
                      backgroundColor: '#fffaf5'
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 14px 8px',
              color: '#fffaf5',
              zIndex: 3
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {activeMood && (
                <Flower type={activeMood.flower} color={activeMood.color} size={22} />
              )}
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{activeStory.date}</div>
                {activeMood && (
                  <div style={{ fontSize: 11, opacity: 0.85 }}>{activeMood.name}</div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStoryOpen(false)}
              aria-label="Close recap story"
              style={{
                background: 'rgba(255, 250, 245, 0.16)',
                border: 'none',
                color: '#fffaf5',
                width: 32,
                height: 32,
                borderRadius: '50%',
                fontSize: 20,
                lineHeight: 1,
                cursor: 'pointer'
              }}
            >
              ×
            </button>
          </div>

          {/* Photo + Tap zones */}
          <div
            style={{
              position: 'relative',
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
            onPointerDown={() => setIsPaused(true)}
            onPointerUp={() => setIsPaused(false)}
            onPointerLeave={() => setIsPaused(false)}
            onPointerCancel={() => setIsPaused(false)}
          >
            <img
              src={activeStory.photoPath}
              alt={activeStory.caption || activeStory.date}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                pointerEvents: 'none'
              }}
            />

            {/* Left tap = previous, Right tap = next */}
            <div
              onClick={goPrevStory}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: '35%',
                zIndex: 2
              }}
            />
            <div
              onClick={goNextStory}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: 0,
                width: '65%',
                zIndex: 2
              }}
            />
          </div>

          {/* Caption + Open day button */}
          <div
            style={{
              padding: '14px 16px 22px',
              background:
                'linear-gradient(to top, rgba(26, 20, 18, 0.92), rgba(26, 20, 18, 0))',
              color: '#fffaf5',
              zIndex: 3,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 12
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.4,
                fontFamily: 'Georgia, serif'
              }}
            >
              {activeStory.caption || ''}
            </p>
            <button
              type="button"
              onClick={() => {
                setStoryOpen(false);
                onSelectDate(activeStory.date);
              }}
              style={{
                flexShrink: 0,
                background: 'rgba(255, 250, 245, 0.18)',
                border: '1px solid rgba(255, 250, 245, 0.35)',
                color: '#fffaf5',
                borderRadius: 999,
                padding: '6px 12px',
                fontSize: 12,
                cursor: 'pointer'
              }}
            >
              Open day
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
