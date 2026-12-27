'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useCatalog } from '@/components/CatalogProvider';
import { Check, Lock } from 'lucide-react';
import { ProgressBar } from '@/components/ProgressBar';
import { SearchBox } from '@/components/SearchBox';
import { SongCover } from '@/components/SongCover';
import type { SongSummary } from '@/content/catalog';
import { COLLECTIONS, COLLECTION_LABELS } from '@/content/types';
import { matchesSearch } from '@/lib/search';
import { useProgress } from '@/progress/ProgressProvider';
import { songPartProgress, songStates } from '@/tree/state';

/** Songs whose full tab is here, because nobody owns them, or the modern ones that link to it elsewhere. */
export type SongSection = 'modern' | 'full-tabs';

const SECTIONS: { id: SongSection; href: string; label: string }[] = [
  { id: 'modern', href: '/songs', label: 'Modern songs' },
  { id: 'full-tabs', href: '/songs/full-tabs', label: 'Full tabs' },
];

/** The songs in one section, in groups. A search looks through every song, whichever section it's in. */
export function SongListView({ section }: { section: SongSection }) {
  const { songs } = useCatalog();
  const [query, setQuery] = useState('');
  const searching = query.trim() !== '';
  const found = [...songs.values()].filter((s) => matchesSearch(query, [s.title, s.artist]));
  const modern = found.filter((s) => !s.publicDomain);
  const levels = [...new Set(modern.map((s) => s.level))].sort((a, b) => a - b);
  const groups = [
    ...COLLECTIONS.map((c) => ({ section: 'full-tabs', title: COLLECTION_LABELS[c], songs: found.filter((s) => s.publicDomain?.collection === c).sort((a, b) => a.level - b.level) })),
    ...levels.map((level) => ({ section: 'modern', title: `Level ${level}`, songs: modern.filter((s) => s.level === level) })),
  ].filter((g) => g.songs.length > 0 && (searching || g.section === section));

  return (
    <div className="space-y-10">
      <nav aria-label="Kinds of song" className="flex gap-2">
        {SECTIONS.map(({ id, href, label }) => (
          <Link
            key={id}
            href={href}
            aria-current={id === section ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold transition ${id === section ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:ring-stone-300'}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <SearchBox value={query} onChange={setQuery} label="Search songs or artists" />
      {searching && groups.length === 0 && <p className="text-stone-500">No songs match “{query.trim()}”.</p>}
      {groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">{group.title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {group.songs.map((song) => <SongCard key={song.id} song={song} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SongCard({ song }: { song: SongSummary }) {
  const { songs, tree } = useCatalog();
  const { done, songDone } = useProgress();
  const states = songStates(tree, songDone);
  const state = states.get(song.id);
  const first = song.arrangements[0];
  const p = songPartProgress(done, first.requires);
  const waitingFor = song.unlocksAfter.filter((id) => states.get(id) !== 'done').map((id) => songs.get(id)?.title ?? id);
  return (
    <li>
      <Link
        href={`/songs/${song.id}`}
        className={`group flex h-full gap-4 rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${state === 'done' ? 'border-emerald-300' : 'border-stone-200'}`}
      >
        <SongCover song={song} className={`h-20 w-20 rounded-xl ${state === 'locked' ? 'opacity-60 grayscale-[60%]' : ''}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{song.title}</p>
            {state === 'done' && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                <Check strokeWidth={3} className="h-3 w-3" />Played
              </span>
            )}
            {state === 'locked' && <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-stone-400" />}
          </div>
          <p className="text-sm text-stone-500">{song.artist} · {song.publicDomain ? `Level ${song.level}` : song.key}</p>
          {song.outline ? (
            <p className="mt-3 text-sm text-stone-400">Write-up coming soon</p>
          ) : state === 'done' ? (
            <p className="mt-3 text-sm text-emerald-700">You can play it</p>
          ) : (
            <div className="mt-3">
              <p className="mb-1.5 truncate text-sm text-stone-700">{first.title}</p>
              <div className="flex items-center gap-2">
                <ProgressBar done={p.done} total={p.total} />
                <span className="shrink-0 text-xs tabular-nums text-stone-500">{p.done}/{p.total} skills</span>
              </div>
            </div>
          )}
          {state === 'locked' && waitingFor.length > 0 && (
            <p className="mt-2 text-xs text-stone-400">Comes after {waitingFor.join(', ')}</p>
          )}
        </div>
      </Link>
    </li>
  );
}
