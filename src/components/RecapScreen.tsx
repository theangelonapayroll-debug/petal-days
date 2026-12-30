import React, { useEffect, useMemo, useState } from 'react';
import { getAllEntries } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  formatDateKey
} from '../types';
import { Flower } from './Flower';

type RecapRange = 'week' | 'month' | 'year' | 'custom';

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
  const [includeMoodsInExport, setIncludeMoodsInExport] = useState(false);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [notice, setNotice] = useState('');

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

  const handleSaveAsImage = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = includeMoodsInExport ? 1080 : 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Blush background
    ctx.fillStyle = '#FBE3E4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Title
    ctx.fillStyle = '#4A3B30';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      range === 'year'
        ? `${currentYear} scrapbook`
        : range === 'month'
          ? `${MONTH_LABELS[currentMonth]} scrapbook`
          : range === 'week'
            ? 'Your week in stamps'
            : 'Custom scrapbook',
      canvas.width / 2,
      96
    );

    ctx.fillStyle = '#756154';
    ctx.font = '28px sans-serif';
    ctx.fillText(
      `${filteredEntries.length} ${filteredEntries.length === 1 ? 'flower' : 'flowers'} planted`,
      canvas.width / 2,
      146
    );

    // Garden card
    ctx.fillStyle = '#FFFAF5';
    ctx.fillRect(60, 190, canvas.width - 120, 560);

    // Draw dots for each flower in range
    const cols = 7;
    filteredEntries.slice(0, 49).forEach((entry, idx) => {
      const mood = moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = 150 + col * 100;
      const cy = 270 + row * 70;

      ctx.strokeStyle = '#5E8C54';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 8);
      ctx.lineTo(cx, cy + 28);
      ctx.stroke();

      ctx.fillStyle = mood.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    });

    if (includeMoodsInExport && moodCounts.length > 0) {
      ctx.fillStyle = '#4A3B30';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('Mood summary', canvas.width / 2, 815);

      ctx.font = '24px sans-serif';
      moodCounts.slice(0, 5).forEach((item, i) => {
        ctx.fillText(
          `${item.mood.name}: ${item.count}`,
          canvas.width / 2,
          862 + i * 38
        );
      });
    }

    const fileName = `petal-days-recap-${range}.png`;

    canvas.toBlob(async (blob) => {
      if (!blob) {
        setNotice('Could not generate image.');
        return;
      }

      const file = new File([blob], fileName, { type: 'image/png' });

      // Prefer native Share/Save sheet on Android & mobile browsers
      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: 'Petal Days Recap'
          });
          setNotice('Recap image ready to save.');
          return;
        } catch (err) {
          // User cancelled share sheet
          if ((err as Error)?.name === 'AbortError') return;
        }
      }

      // Fallback download for desktop browsers
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Recap image saved.');
    }, 'image/png');
  };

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
              setNotice('');
            }}
          >
            {r.charAt(0).toUpperCase() + r.slice(1)}
          </button>
        ))}
      </div>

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

      <div className="settings-card">
        <label className="settings-row" style={{ cursor: 'pointer' }}>
          <span>Include moods in exported image</span>
          <input
            type="checkbox"
            checked={includeMoodsInExport}
            onChange={(e) => setIncludeMoodsInExport(e.target.checked)}
          />
        </label>
      </div>

      <button type="button" className="btn-save-image" onClick={handleSaveAsImage}>
        Save as image
      </button>

      {notice && (
        <p className="subtitle" style={{ textAlign: 'center', marginTop: 10 }}>
          {notice}
        </p>
      )}
    </section>
  );
};
