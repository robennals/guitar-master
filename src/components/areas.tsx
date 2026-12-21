import { BookOpen, Grid3x3, Guitar, Hand, Headphones, Metronome, Sparkles, Zap, type LucideIcon } from 'lucide-react';
import type { Area } from '@/content/types';

/**
 * Each area of the skill tree gets its own colour and icon, so a skill is
 * recognisable at a glance wherever it appears. Class names are written out
 * in full so Tailwind can find them.
 */
export const AREA_STYLES: Record<Area, { badge: string; bar: string; text: string }> = {
  foundations: { badge: 'bg-sky-100 text-sky-700', bar: 'bg-sky-500', text: 'text-sky-700' },
  chords: { badge: 'bg-amber-100 text-amber-700', bar: 'bg-amber-500', text: 'text-amber-700' },
  rhythm: { badge: 'bg-rose-100 text-rose-700', bar: 'bg-rose-500', text: 'text-rose-700' },
  technique: { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500', text: 'text-emerald-700' },
  lead: { badge: 'bg-violet-100 text-violet-700', bar: 'bg-violet-500', text: 'text-violet-700' },
  ear: { badge: 'bg-teal-100 text-teal-700', bar: 'bg-teal-500', text: 'text-teal-700' },
  theory: { badge: 'bg-indigo-100 text-indigo-700', bar: 'bg-indigo-500', text: 'text-indigo-700' },
  creativity: { badge: 'bg-fuchsia-100 text-fuchsia-700', bar: 'bg-fuchsia-500', text: 'text-fuchsia-700' },
};

const AREA_ICONS: Record<Area, LucideIcon> = {
  foundations: Guitar,
  chords: Grid3x3,
  rhythm: Metronome,
  technique: Hand,
  lead: Zap,
  ear: Headphones,
  theory: BookOpen,
  creativity: Sparkles,
};

export function AreaIcon({ area, className = 'h-5 w-5' }: { area: Area; className?: string }) {
  const Icon = AREA_ICONS[area];
  return <Icon className={className} strokeWidth={1.75} aria-hidden />;
}

/** The area's icon on a tinted rounded square. */
export function AreaBadge({ area, size = 'md' }: { area: Area; size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'h-8 w-8 rounded-lg', md: 'h-10 w-10 rounded-xl', lg: 'h-12 w-12 rounded-xl' }[size];
  const icon = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-6 w-6' }[size];
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${box} ${AREA_STYLES[area].badge}`}>
      <AreaIcon area={area} className={icon} />
    </span>
  );
}
