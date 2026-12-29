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

interface RecapScreenProps {
  moods: Mood[];
  refreshTick: number;
  onSelectDate: (dateKey: string) => void;
}

export const RecapScreen: React.FC<RecapScreenProps> = ({
  moods,
  refreshTick,
  onSelectDate
}) => {
  const today = useMemo(() => new Date(), []);
  const currentYear = today.getFullYear();

  const [range, setRange] = useState<RecapRange>('year');
  const [customStart, setCustomStart] = useState<string>(
    formatDateKey(new Date(currentYear, today.getMonth(), 1))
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

  const filteredEntries = useMemo(() => {
    if (range === 'year') {
      const prefix = `${currentYear}-`;
      return entries.filter((e) => e.date.startsWith(prefix));
    }
    if (range === 'month') {
      const prefix = `${currentYear}-${String(today.getMonth() + 1).padStart(2, '0')}-`;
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
  }, [entries, range, currentYear, today, customStart, customEnd]);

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

  const handleSaveAsImage = () => {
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
      range === 'year' ? `Your ${currentYear} in bloom` : `Petal Days recap`,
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

    const link = document.createElement('a');
    link.download = `petal-days-recap-${range}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setNotice('Recap image saved.');
  };

  return (
    <section>
      <h1 className="heading">
        {range === 'year' ? 'Your year in bloom' : 'Your garden recap'}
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

      {range === 'year' ? (
        <div className="mini-gardens-grid">
          {MONTH_LABELS.map((label, idx) => {
            const list = monthEntries[idx].slice(0, 6);
            return (
              <div className="mini-garden-wrap" key={label}>
                <div className="mini-garden-card">
                  <div className="mini-garden-flowers">
                    {list.length > 0 ? (
                      list.map((entry) => {
                        const mood =
                          moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD;
                        return (
                          <div key={entry.date} className="mini-garden-stem">
                            <Flower
                              type={mood.flower}
                              color={mood.color}
                              size={18}
                              withStem
                              stemHeight={14}
                            />
                          </div>
                        );
                      })
                    ) : (
                      <div className="mini-empty-soil" />
                    )}
                  </div>
                </div>
                <span className="mini-garden-label">{label}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="settings-card">
          <h2 className="card-title">Flowers grown</h2>
          {filteredEntries.length === 0 ? (
            <p className="subtitle" style={{ margin: 0 }}>
              No flowers in this range yet. Those days are still waiting for you.
            </p>
          ) : (
            <div className="recap-flower-row">
              {filteredEntries.map((entry) => {
                const mood =
                  moods.find((m) => m.id === entry.moodId) ?? DEFAULT_DAISY_MOOD;
                return (
                  <button
                    key={entry.date}
                    type="button"
                    className="recap-flower-btn"
                    onClick={() => onSelectDate(entry.date)}
                    title={entry.date}
                  >
                    <Flower type={mood.flower} color={mood.color} size={32} />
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
