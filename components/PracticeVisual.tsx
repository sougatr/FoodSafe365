'use client';
import { useState } from 'react';
import { Thermometer, Snowflake, HandHeart, ClipboardCheck, Bug, Droplets, Sparkles, Users, Utensils } from 'lucide-react';

/**
 * Photo of a food-safety practice, with an illustrated tile as the fallback.
 *
 * To use a real photo: save it as public/images/practices/<key>.jpg
 * (1200x800, under 200 KB) and add its key to PHOTOS_AVAILABLE below.
 * See public/images/practices/README.md for the shot list.
 */
export const PHOTOS_AVAILABLE: string[] = [];

export type PracticeKey =
  | 'fridge' | 'probe' | 'handwash' | 'separation' | 'staff'
  | 'pest' | 'water' | 'cleaning' | 'records';

const TILES: Record<PracticeKey, { label: string; Icon: typeof Thermometer; from: string; to: string; fg: string }> = {
  fridge:     { label: 'Cold storage',     Icon: Snowflake,      from: '#e0f2fe', to: '#bae6fd', fg: '#0369a1' },
  probe:      { label: 'Cook and hold hot', Icon: Thermometer,   from: '#ffedd5', to: '#fed7aa', fg: '#c2410c' },
  handwash:   { label: 'Wash hands',       Icon: HandHeart,      from: '#dcfce7', to: '#bbf7d0', fg: '#15803d' },
  separation: { label: 'Keep raw and cooked apart', Icon: Utensils, from: '#fee2e2', to: '#fecaca', fg: '#b91c1c' },
  staff:      { label: 'Healthy, trained staff', Icon: Users,    from: '#ede9fe', to: '#ddd6fe', fg: '#6d28d9' },
  pest:       { label: 'Pest control',     Icon: Bug,            from: '#fef9c3', to: '#fef08a', fg: '#a16207' },
  water:      { label: 'Safe water and ice', Icon: Droplets,     from: '#cffafe', to: '#a5f3fc', fg: '#0e7490' },
  cleaning:   { label: 'Daily cleaning',   Icon: Sparkles,       from: '#f0fdfa', to: '#99f6e4', fg: '#0f766e' },
  records:    { label: 'Keep records',     Icon: ClipboardCheck, from: '#f1f5f9', to: '#e2e8f0', fg: '#334155' },
};

export default function PracticeVisual({ name, height = 120, rounded = 14 }: { name: PracticeKey; height?: number; rounded?: number }) {
  const [failed, setFailed] = useState(false);
  const tile = TILES[name];
  const hasPhoto = PHOTOS_AVAILABLE.includes(name) && !failed;

  if (hasPhoto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/images/practices/${name}.jpg`}
        alt={tile.label}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{ width: '100%', height, objectFit: 'cover', borderRadius: rounded, display: 'block' }}
      />
    );
  }

  const { Icon } = tile;
  return (
    <div
      role="img"
      aria-label={tile.label}
      style={{
        height, borderRadius: rounded, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: `linear-gradient(135deg, ${tile.from} 0%, ${tile.to} 100%)`, color: tile.fg,
      }}
    >
      <Icon size={Math.min(56, Math.round(height * 0.45))} strokeWidth={1.75} />
    </div>
  );
}
