export type FlowerType =
  | 'cosmos'
  | 'bellflower'
  | 'lily'
  | 'rose'
  | 'tulip'
  | 'poppy'
  | 'daisy'
  | 'sunflower'
  | 'lavender'
  | 'peony'
  | 'bluebell'
  | 'camellia';

export interface Mood {
  id: string;
  name: string;
  flower: FlowerType;
  color: string;
  hidden?: boolean;
  isDefault?: boolean;
}

export interface PlacedSticker {
  id: string;
  emoji: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  rotation: number; // degrees
}

export interface PolaroidFrame {
  id: string;
  name: string;
  bg: string;
  border: string;
  textColor: string;
  hasTape?: boolean;
}

export const POLAROID_FRAMES: PolaroidFrame[] = [
  { id: 'classic', name: 'Classic', bg: '#fffdf9', border: '#ece6dc', textColor: '#4b433b' },
  { id: 'sage', name: 'Sage', bg: '#f2f7f2', border: '#d4e4d4', textColor: '#2f4b32' },
  { id: 'blush', name: 'Blush', bg: '#fff4f6', border: '#f4d3da', textColor: '#6d3544' },
  { id: 'film', name: 'Film', bg: '#262320', border: '#181614', textColor: '#f6e7c8' },
  { id: 'linen', name: 'Linen', bg: '#fbf6ec', border: '#e8dcc7', textColor: '#5c4932', hasTape: true }
];

export const STICKERS = [
  { id: 'sparkle', emoji: '✨', label: 'Sparkle' },
  { id: 'daisy', emoji: '🌼', label: 'Daisy' },
  { id: 'tulip', emoji: '🌷', label: 'Tulip' },
  { id: 'leaf', emoji: '🌿', label: 'Leaf' },
  { id: 'sun', emoji: '☀️', label: 'Sun' },
  { id: 'tea', emoji: '🍵', label: 'Tea' },
  { id: 'heart', emoji: '🤍', label: 'Heart' },
  { id: 'butterfly', emoji: '🦋', label: 'Butterfly' },
  { id: 'ribbon', emoji: '🎀', label: 'Ribbon' },
  { id: 'cloud', emoji: '☁️', label: 'Cloud' },
  { id: 'moon', emoji: '🌙', label: 'Moon' }
];

export interface DiaryEntry {
  date: string; // YYYY-MM-DD
  photoPath: string; // base64 data URL (fallback/web) or compressed private file ref
  caption: string;
  moodId: string | null; // null -> default white daisy
  starred?: boolean;
  frameId?: string;
  stickers?: PlacedSticker[];
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  reminderEnabled: boolean;
  reminderTime: string; // "HH:MM"
}

export const STARTER_MOODS: Mood[] = [
  { id: 'happy', name: 'happy', flower: 'cosmos', color: '#F4C44E', isDefault: true },
  { id: 'calm', name: 'calm', flower: 'bellflower', color: '#6DA8DC', isDefault: true },
  { id: 'excited', name: 'excited', flower: 'lily', color: '#F28E5B', isDefault: true },
  { id: 'loved', name: 'loved', flower: 'rose', color: '#E88CA5', isDefault: true },
  { id: 'tired', name: 'tired', flower: 'tulip', color: '#A588C9', isDefault: true },
  { id: 'sad', name: 'sad', flower: 'bellflower', color: '#6C73B8', isDefault: true },
  { id: 'anxious', name: 'anxious', flower: 'lily', color: '#B07CC6', isDefault: true },
  { id: 'angry', name: 'angry', flower: 'poppy', color: '#E05A4F', isDefault: true }
];

export const DEFAULT_DAISY_MOOD: Mood = {
  id: 'default-daisy',
  name: 'no mood',
  flower: 'daisy',
  color: '#FFFFFF',
  isDefault: true
};

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
}
