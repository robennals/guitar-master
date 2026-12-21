'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useCatalog } from '@/components/CatalogProvider';
import { Check, Lock } from 'lucide-react';
import { ProgressBar } from '@/components/ProgressBar';
import { SearchBox } from '@/components/SearchBox';
import { SongCover } from '@/components/SongCover';
import { matchesSearch } from '@/lib/search';
import { useProgress } from '@/progress/ProgressProvider';
import { songPartProgress, songStates } from '@/tree/state';

export function SongListView() {
  const { songs, tree } = useCatalog();
  const { done, songDone } = useProgress();
  const [query, setQuery] = useState('');
  const states = songStates(tree, songDone);
  const all = [...songs.values()].filter((s) => matchesSearch(query, [s.title, s.artist]));
  const levels = [...new Set(all.map((s) => s.level))].sort((a, b) => a - b);

  return (
    <div className="space-y-10">
      <SearchBox value={query} onChange={setQuery} label="Search songs or artists" />
      {all.length === 0 && query.trim() && <p className="text-stone-500">No songs match “{query.trim()}”.</p>}
      {levels.map((level) => (
        <section key={level}>
          <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">Level {level}</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {all.filter((s) => s.level === level).map((song) => {
              const state = states.get(song.id);
              const first = song.arrangements[0];
              const p = songPartProgress(done, first.requires);
              const waitingFor = song.unlocksAfter.filter((id) => states.get(id) !== 'done').map((id) => songs.get(id)?.title ?? id);
              return (
                <li key={song.id}>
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
                      <p className="text-sm text-stone-500">{song.artist} · {song.key}</p>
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
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
