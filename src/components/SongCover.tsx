import type { SongSummary } from '@/content/catalog';

const COVERS = [
  'from-amber-500 to-rose-600',
  'from-indigo-500 to-violet-700',
  'from-emerald-500 to-teal-700',
  'from-rose-500 to-fuchsia-700',
  'from-sky-500 to-indigo-700',
  'from-orange-400 to-amber-700',
  'from-stone-600 to-stone-900',
];

/** Picks a cover colour from the song's id, so each song always looks the same. */
function coverFor(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length];
}

/** Stand-in album art: a gradient with a record and the song's initials. */
export function SongCover({ song, className = 'h-16 w-16 rounded-xl' }: { song: Pick<SongSummary, 'id' | 'title'>; className?: string }) {
  const initials = song.title.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return (
    <div className={`relative shrink-0 overflow-hidden bg-linear-to-br ${coverFor(song.id)} ${className}`} aria-hidden>
      <div className="absolute -right-1/4 -bottom-1/4 aspect-square w-3/4 rounded-full border-[6px] border-white/15 bg-black/10" />
      <div className="absolute -right-1/4 -bottom-1/4 flex aspect-square w-3/4 items-center justify-center">
        <div className="h-1/4 w-1/4 rounded-full bg-white/25" />
      </div>
      <span className="absolute top-2 left-2.5 font-display text-lg font-semibold text-white/95 drop-shadow-sm">{initials}</span>
    </div>
  );
}
