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

interface SoilSegment {
  y: number;     // vertical center in image %
  left: number;  // left soil edge in image %
  right: number; // right soil edge in image %
}

// Set to false once you have calibrated and pasted SOIL_SEGMENTS
const SHOW_CALIBRATE_BUTTON = true;

const SEGMENT_LABELS = [
  'Row 1 (Left lobe)',
  'Row 1 (Right lobe)',
  'Row 2',
  'Row 3',
  'Row 4',
  'Row 5',
  'Row 6 (Bottom tip)'
];

// Soil edges in image %: [row1-left, row1-right, row2, row3, row4, row5, row6]
// Use Calibrate mode to capture exact values for your courtyard-bg.webp
const SOIL_SEGMENTS: SoilSegment[] = [
  { y: 45.5, left: 20.5, right: 41.5 }, // Row 1 (Left lobe)
  { y: 45.5, left: 58.5, right: 79.5 }, // Row 1 (Right lobe)
  { y: 52.0, left: 16.0, right: 84.0 }, // Row 2
  { y: 58.5, left: 17.0, right: 83.0 }, // Row 3
  { y: 65.0, left: 22.0, right: 78.0 }, // Row 4
  { y: 71.5, left: 30.0, right: 70.0 }, // Row 5
  { y: 78.0, left: 44.0, right: 56.0 }  // Row 6 (Bottom tip)
];

// Slots per segment for each month length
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

  // Track the image's real aspect ratio so % coordinates stay locked to pixels
  const [imgAspect, setImgAspect] = useState<number>(9 / 16);

  // Calibrate mode state
  const [calibrating, setCalibrating] = useState(false);
  const [tapPoints, setTapPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [segments, setSegments] = useState<SoilSegment[]>(SOIL_SEGMENTS);
  const [calibratedCode, setCalibratedCode] = useState<string>('');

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

  // Compute uniform square slot size (% of container width) that fits the tightest row
  const { heartPlots, slotSizePct } = useMemo(() => {
    const counts = getSegmentCounts(daysInMonth);

    // Find tightest horizontal step across all segments
    let maxSlotWidthPct = 14;
    segments.forEach((seg, idx) => {
      const count = counts[idx];
      if (count <= 0) return;
      const span = Math.max(2, seg.right - seg.left);
      const fit = span / count;
      if (fit < maxSlotWidthPct) {
        maxSlotWidthPct = fit;
      }
    });

    // Also constrain vertically so rows don't overlap (convert height % -> width % via imgAspect)
    const uniqueYs = [segments[0].y, segments[2].y, segments[3].y, segments[4].y, segments[5].y, segments[6].y];
    let minRowGapYPct = 100;
    for (let i = 1; i < uniqueYs.length; i++) {
      const gap = Math.abs(uniqueYs[i] - uniqueYs[i - 1]);
      if (gap > 0 && gap < minRowGapYPct) {
        minRowGapYPct = gap;
      }
    }
    const maxSlotFromHeightPct = minRowGapYPct / imgAspect;

    const finalSlotSizePct = Math.max(
      4,
      Math.min(maxSlotWidthPct, maxSlotFromHeightPct) * 0.92
    );

    const plots: Array<{
      day: number;
      dateKey: string;
      x: number;
      y: number;
    }> = [];

    let dayCounter = 1;
    segments.forEach((seg, segIdx) => {
      const count = counts[segIdx];
      if (count <= 0) return;

      const centerX = (seg.left + seg.right) / 2;
      const span = Math.max(0, seg.right - seg.left);

      // For short rows, use the uniform slot step and keep them centered
      const step =
        count === 1
          ? 0
          : Math.min(span / count, finalSlotSizePct * 1.15);
      const groupWidth = step * (count - 1);
      const startX = centerX - groupWidth / 2;

      for (let i = 0; i < count; i++) {
        if (dayCounter > daysInMonth) break;
        const dt = new Date(viewYear, viewMonth, dayCounter);
        plots.push({
          day: dayCounter,
          dateKey: formatDateKey(dt),
          x: startX + i * step,
          y: seg.y
        });
        dayCounter++;
      }
    });

    return { heartPlots: plots, slotSizePct: finalSlotSizePct };
  }, [viewYear, viewMonth, daysInMonth, segments, imgAspect]);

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
    if (calibrating) return;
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

  const startCalibrate = () => {
    setCalibrating(true);
    setTapPoints([]);
    setCalibratedCode('');
  };

  const cancelCalibrate = () => {
    setCalibrating(false);
    setTapPoints([]);
  };

  const handleImageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!calibrating || tapPoints.length >= 14) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));

    const next = [...tapPoints, { x, y }];
    setTapPoints(next);

    if (next.length === 14) {
      const built: SoilSegment[] = [];
      for (let i = 0; i < 7; i++) {
        const p1 = next[i * 2];
        const p2 = next[i * 2 + 1];
        const left = Math.min(p1.x, p2.x);
        const right = Math.max(p1.x, p2.x);
        const avgY = Number(((p1.y + p2.y) / 2).toFixed(1));
        built.push({ y: avgY, left, right });
      }
      setSegments(built);
      setCalibrating(false);

      const snippet = [
        'const SOIL_SEGMENTS: SoilSegment[] = [',
        ...built.map(
          (s, i) =>
            `  { y: ${s.y}, left: ${s.left}, right: ${s.right} }, // ${SEGMENT_LABELS[i]}`
        ),
        '];'
      ].join('\n');
      setCalibratedCode(snippet);
    }
  };

  const nextSegIndex = Math.floor(tapPoints.length / 2);
  const nextEdgeLabel = tapPoints.length % 2 === 0 ? 'LEFT' : 'RIGHT';

  return (
    <section>
      <div className="garden-header">
        <div>
          <h1 className="heading">{monthName} garden</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            {bloomingCount} {bloomingCount === 1 ? 'flower is' : 'flowers are'} blooming
          </p>
        </div>
        <div className="garden-arrows" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {SHOW_CALIBRATE_BUTTON && (
            <button
              type="button"
              onClick={calibrating ? cancelCalibrate : startCalibrate}
              style={{
                fontSize: 12,
                padding: '6px 10px',
                borderRadius: 999,
                border: '1px solid #d9cbb8',
                background: calibrating ? '#7a4a78' : '#fffaf5',
                color: calibrating ? '#fffaf5' : '#4a3b30',
                cursor: 'pointer'
              }}
            >
              {calibrating ? 'Cancel' : 'Calibrate'}
            </button>
          )}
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

      {calibrating && (
        <p
          className="subtitle"
          style={{
            marginTop: 0,
            marginBottom: 8,
            fontWeight: 600,
            color: '#7a4a78'
          }}
        >
          Tap {tapPoints.length + 1}/14: <strong>{nextEdgeLabel}</strong> soil edge of{' '}
          {SEGMENT_LABELS[nextSegIndex]}
        </p>
      )}

      {notice && !calibrating && (
        <p className="subtitle" style={{ marginTop: 0, marginBottom: 10 }}>
          {notice}
        </p>
      )}

      {calibratedCode && (
        <div
          style={{
            marginBottom: 10,
            padding: 10,
            borderRadius: 12,
            background: '#fffaf5',
            border: '1px solid #d9cbb8'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6
            }}
          >
            <strong style={{ fontSize: 12, color: '#4a3b30' }}>
              Paste into GardenScreen.tsx:
            </strong>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(calibratedCode)}
              style={{
                fontSize: 11,
                padding: '4px 8px',
                borderRadius: 6,
                border: '1px solid #d9cbb8',
                background: '#f6e8ea',
                cursor: 'pointer'
              }}
            >
              Copy
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              fontSize: 10,
              overflowX: 'auto',
              whiteSpace: 'pre',
              color: '#4a3b30'
            }}
          >
            {calibratedCode}
          </pre>
        </div>
      )}

      {/* Cozy Courtyard Canvas matched to the image's exact natural aspect ratio */}
      <div
        onClick={handleImageTap}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: `${imgAspect}`,
          borderRadius: 22,
          backgroundColor: '#f6e8ea',
          boxShadow:
            'inset 0 2px 10px rgba(74, 59, 48, 0.14), 0 8px 22px rgba(74, 59, 48, 0.14)',
          border: '3px solid #d9cbb8',
          overflow: 'hidden',
          cursor: calibrating ? 'crosshair' : 'default'
        }}
      >
        <img
          src={`${import.meta.env.BASE_URL}courtyard-bg.webp`}
          alt="Garden courtyard"
          loading="eager"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setImgAspect(img.naturalWidth / img.naturalHeight);
            }
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            pointerEvents: 'none',
            userSelect: 'none'
          }}
        />

        {/* Visual markers for tapped calibration points */}
        {calibrating &&
          tapPoints.map((pt, i) => (
            <span
              key={i}
              style={{
                position: 'absolute',
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: '#ff3b30',
                border: '2px solid #fff',
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none',
                zIndex: 20
              }}
            />
          ))}

        {/* Absolutely positioned square slots centered on their (x, y) soil coordinates */}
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
                width: `${slotSizePct}%`,
                aspectRatio: '1 / 1',
                transform: 'translate(-50%, -50%)',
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
                cursor: calibrating ? 'crosshair' : 'pointer',
                pointerEvents: calibrating ? 'none' : 'auto',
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
    </section>
  );
};
