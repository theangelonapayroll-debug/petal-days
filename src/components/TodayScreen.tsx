import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { compressImage, deleteEntry, getEntry, saveEntry } from '../db';
import {
  DEFAULT_DAISY_MOOD,
  DiaryEntry,
  Mood,
  formatDisplayDate
} from '../types';
import { Flower } from './Flower';

interface TodayScreenProps {
  dateKey: string;
  moods: Mood[];
  onSaved: () => void;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({ dateKey, moods, onSaved }) => {
  const [photo, setPhoto] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const [existing, setExisting] = useState<DiaryEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [bloomKey, setBloomKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const visibleMoods = moods.filter((m) => !m.hidden);
  const activeMood =
    moods.find((m) => m.id === selectedMoodId) ?? DEFAULT_DAISY_MOOD;

  useEffect(() => {
    let active = true;
    getEntry(dateKey).then((entry) => {
      if (!active) return;
      if (entry) {
        setExisting(entry);
        setPhoto(entry.photoPath);
        setCaption(entry.caption);
        setSelectedMoodId(entry.moodId);
      } else {
        setExisting(null);
        setPhoto('');
        setCaption('');
        setSelectedMoodId(null);
      }
      setStatusMsg('');
    });
    return () => {
      active = false;
    };
  }, [dateKey]);

  const pickWithCapacitor = async (source: CameraSource) => {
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
      // Fallback to browser file input when running on web preview
      fileInputRef.current?.click();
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

  const handleSave = async () => {
    if (!photo) {
      setStatusMsg('Add a photo first to plant today’s flower.');
      return;
    }
    setSaving(true);
    const now = Date.now();
    const entry: DiaryEntry = {
      date: dateKey,
      photoPath: photo,
      caption: caption.trim(),
      moodId: selectedMoodId,
      starred: existing?.starred ?? false,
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
    await deleteEntry(dateKey);
    setExisting(null);
    setPhoto('');
    setCaption('');
    setSelectedMoodId(null);
    setStatusMsg('Entry removed.');
    onSaved();
  };

  return (
    <section>
      <h1 className="heading">{formatDisplayDate(dateKey)}</h1>
      <p className="subtitle">Pick a mood to plant its flower</p>

      <div className="today-stage">
        <div className="polaroid">
          <div className="photo-slot">
            {photo ? (
              <img src={photo} alt="Today's memory" />
            ) : (
              <>
                <div className="photo-placeholder-text">Add today’s photo</div>
                <div className="photo-actions">
                  <button
                    type="button"
                    className="btn-pill"
                    onClick={() => pickWithCapacitor(CameraSource.Camera)}
                  >
                    Camera
                  </button>
                  <button
                    type="button"
                    className="btn-pill soft"
                    onClick={() => pickWithCapacitor(CameraSource.Photos)}
                  >
                    Gallery
                  </button>
                </div>
              </>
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

          <input
            className="caption-input"
            type="text"
            placeholder="write a little something..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />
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
          {saving ? 'Planting...' : existing ? 'Update memory' : 'Save today'}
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
