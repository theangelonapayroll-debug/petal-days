import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { compressImage, deleteEntry, getEntry, saveEntry } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  POLAROID_FRAMES,
  PlacedSticker,
  STICKERS
} from '../types';
import { Flower } from './Flower.tsx';

interface TodayScreenProps {
  dateKey: string;
  moods: Mood[];
  onSaved: () => void;
  onDateChange?: (nextDateKey: string) => void;
}

const getTodayKey = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDayAndMonth = (key: string): { day: number; month: string } => {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    day: dt.getDate(),
    month: dt.toLocaleDateString('en-GB', { month: 'long' })
  };
};

export const TodayScreen: React.FC<TodayScreenProps> = ({
  dateKey,
  moods,
  onSaved,
  onDateChange
}) => {
  const [activeDate, setActiveDate] = useState<string>(dateKey);
  const [photo, setPhoto] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const [frameId, setFrameId] = useState<string>('classic');
  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [existing, setExisting] = useState<DiaryEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [bloomKey, setBloomKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const captionRef = useRef<HTMLTextAreaElement>(null);

  const todayKey = getTodayKey();
  const isToday = activeDate === todayKey;
  const { day: displayDay, month: displayMonth } = getDayAndMonth(activeDate);

  const visibleMoods = moods.filter((m) => !m.hidden);
  const activeMood =
    moods.find((m) => m.id === selectedMoodId) ?? DEFAULT_DAISY_MOOD;
  const activeFrame =
    POLAROID_FRAMES.find((f) => f.id === frameId) ?? POLAROID_FRAMES[0];

  useEffect(() => {
    setActiveDate(dateKey);
  }, [dateKey]);

  const changeDate = (nextKey: string) => {
    if (!nextKey || nextKey > todayKey) return;
    setActiveDate(nextKey);
    onDateChange?.(nextKey);
  };

  useEffect(() => {
    const el = captionRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [caption]);

  useEffect(() => {
    let active = true;
    getEntry(activeDate).then((entry) => {
      if (!active) return;
      if (entry) {
        setExisting(entry);
        setPhoto(entry.photoPath);
        setCaption(entry.caption);
        setSelectedMoodId(entry.moodId);
        setFrameId(entry.frameId ?? 'classic');
        setStickers(entry.stickers ?? []);
      } else {
        setExisting(null);
        setPhoto('');
        setCaption('');
        setSelectedMoodId(null);
        setFrameId('classic');
        setStickers([]);
      }
      setStatusMsg('');
    });
    return () => {
      active = false;
    };
  }, [activeDate]);

  const pickWithCapacitor = async (source: CameraSource) => {
    if (!Capacitor.isNativePlatform()) {
      fileInputRef.current?.click();
      return;
    }

    try {
      const result = await Camera.getPhoto({
        quality: 85,
        resultType: CameraResultType.DataUrl,
        source
      });
      if (result.dataUrl) {
        const compressed = await compressImage(result.dataUrl);
        setPhoto(compressed);
        setStatusMsg('');
      }
    } catch {
      // User cancelled or permission denied
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const compressed = await compressImage(reader.result);
        setPhoto(compressed);
        setStatusMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const addSticker = (emoji: string) => {
    const next: PlacedSticker = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji,
      x: 18 + Math.random() * 64,
      y: 18 + Math.random() * 64,
      rotation: Math.floor(Math.random() * 32) - 16
    };
    setStickers((prev) => [...prev, next]);
  };

  const removeSticker = (id: string) => {
    setStickers((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSave = async () => {
    if (!photo) {
      setStatusMsg('Add a photo first to plant this day’s flower.');
      return;
    }
    setSaving(true);
    const now = Date.now();
    const entry: DiaryEntry = {
      date: activeDate,
      photoPath: photo,
      caption: caption.trim(),
      moodId: selectedMoodId,
      starred: existing?.starred ?? false,
      frameId,
      stickers,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    await saveEntry(entry);
    setExisting(entry);
    setBloomKey((k) => k + 1);
    setSaving(false);
    setStatusMsg('Saved in your garden.');
    onSaved();
  };

  const handleDelete = async () => {
    if (!existing) return;
    await deleteEntry(activeDate);
    setExisting(null);
    setPhoto('');
    setCaption('');
    setSelectedMoodId(null);
    setFrameId('classic');
    setStickers([]);
    setStatusMsg('Entry removed.');
    onSaved();
  };

  return (
    <section>
      <div className="today-stage">
        <div
          className="polaroid"
          style={{
            position: 'relative',
            backgroundColor: activeFrame.bg,
            border: `1px solid ${activeFrame.border}`,
            transition: 'background-color 0.2s, border-color 0.2s'
          }}
        >
          {activeFrame.hasTape && (
            <div
              style={{
                position: 'absolute',
                top: -10,
                left: '50%',
                transform: 'translateX(-50%) rotate(-2deg)',
                width: 64,
                height: 18,
                backgroundColor: 'rgba(232, 200, 130, 0.72)',
                borderRadius: 2,
                boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
                pointerEvents: 'none',
                zIndex: 3
              }}
            />
          )}

          <div className="photo-slot" style={{ position: 'relative' }}>
            {photo ? (
              <>
                <img src={photo} alt="Memory" />
                {stickers.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => removeSticker(s.id)}
                    title="Tap to remove"
                    style={{
                      position: 'absolute',
                      left: `${s.x}%`,
                      top: `${s.y}%`,
                      transform: `translate(-50%, -50%) rotate(${s.rotation}deg)`,
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: 28,
                      lineHeight: 1,
                      cursor: 'pointer',
                      filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.2))',
                      zIndex: 2
                    }}
                  >
                    {s.emoji}
                  </button>
                ))}
              </>
            ) : (
              <button
                type="button"
                onClick={() => pickWithCapacitor(CameraSource.Prompt)}
                aria-label={isToday ? 'Add today’s photo' : 'Add a photo for this day'}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0
                }}
              >
                <svg
                  width="38"
                  height="38"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7b4e7c"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>
            )}
          </div>

          {photo && (
            <div className="photo-actions" style={{ marginTop: 8 }}>
              <button
                type="button"
                className="btn-pill soft"
                onClick={() => pickWithCapacitor(CameraSource.Camera)}
              >
                Retake
              </button>
              <button
                type="button"
                className="btn-pill soft"
                onClick={() => pickWithCapacitor(CameraSource.Photos)}
              >
                Replace
              </button>
            </div>
          )}

          <textarea
            ref={captionRef}
            className="caption-input"
            rows={1}
            placeholder="write a little something..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            style={{
              color: activeFrame.textColor,
              width: '100%',
              resize: 'none',
              overflow: 'hidden',
              lineHeight: 1.4,
              fontFamily: 'inherit',
              boxSizing: 'border-box'
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />
        </div>

        {/* Right column: Stacked date directly above the flower pot */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            alignSelf: 'stretch'
          }}
        >
          <div
            style={{
              textAlign: 'center',
              marginTop: 14,
              userSelect: 'none'
            }}
          >
            <div
              style={{
                fontFamily: 'Georgia, "Times New Roman", serif',
                fontSize: 42,
                fontWeight: 700,
                lineHeight: 0.95,
                color: '#6d3e6e'
              }}
            >
              {displayDay}
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: '#8a6b88',
                marginTop: 3,
                letterSpacing: '0.02em'
              }}
            >
              {displayMonth}
            </div>
            {!isToday && (
              <button
                type="button"
                className="btn-pill soft"
                onClick={() => changeDate(todayKey)}
                style={{
                  fontSize: 10,
                  padding: '3px 8px',
                  marginTop: 6,
                  whiteSpace: 'nowrap'
                }}
              >
                ← Today
              </button>
            )}
          </div>

          <div className="plant-pot">
            <div key={bloomKey} style={{ marginBottom: -8, zIndex: 1 }}>
              <Flower
                type={activeMood.flower}
                color={activeMood.color}
                size={76}
                withStem
                stemHeight={108}
                animate={bloomKey > 0}
                sway
              />
            </div>
            <div className="soil-mound" />
          </div>
        </div>
      </div>

      {/* Frames & Stickers Picker */}
      {photo && (
        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 14,
            backgroundColor: 'rgba(255,253,249,0.8)',
            border: '1px solid #ece6dc'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              overflowX: 'auto',
              paddingBottom: 8
            }}
          >
            <span style={{ fontSize: 12, color: '#7a7065', marginRight: 2 }}>
              Frame:
            </span>
            {POLAROID_FRAMES.map((frame) => {
              const active = frame.id === frameId;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setFrameId(frame.id)}
                  className={`btn-pill ${active ? '' : 'soft'}`}
                  style={{ fontSize: 12, padding: '4px 10px', flexShrink: 0 }}
                >
                  {frame.name}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6
            }}
          >
            <span style={{ fontSize: 12, color: '#7a7065', marginRight: 2 }}>
              Stickers:
            </span>
            {STICKERS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => addSticker(s.emoji)}
                title={`Add ${s.label}`}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: '1px solid #e5ddd0',
                  backgroundColor: '#fff',
                  fontSize: 16,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {s.emoji}
              </button>
            ))}
          </div>
          {stickers.length > 0 && (
            <p style={{ fontSize: 11, color: '#8f8478', margin: '6px 0 0' }}>
              Tap a sticker on the photo to remove it.
            </p>
          )}
        </div>
      )}

      <div className="mood-grid">
        {visibleMoods.map((mood) => {
          const selected = selectedMoodId === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              className={`mood-card ${selected ? 'selected' : ''}`}
              onClick={() => setSelectedMoodId(selected ? null : mood.id)}
            >
              <Flower type={mood.flower} color={mood.color} size={40} />
              <span className="mood-label">{mood.name}</span>
            </button>
          );
        })}
      </div>

      <div className="save-bar">
        <button
          type="button"
          className="btn-save"
          onClick={handleSave}
          disabled={saving}
        >
          {saving
            ? 'Planting...'
            : existing
              ? 'Update memory'
              : isToday
                ? 'Save today'
                : 'Save memory'}
        </button>
        {existing && (
          <button type="button" className="btn-pill soft" onClick={handleDelete}>
            Delete
          </button>
        )}
      </div>

      {statusMsg && (
        <p className="subtitle" style={{ textAlign: 'center', marginTop: 10 }}>
          {statusMsg}
        </p>
      )}
    </section>
  );
};
