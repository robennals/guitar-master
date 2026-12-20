'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { useProgress } from '@/progress/ProgressProvider';
import { songPartProgress, songStates } from '@/tree/state';

export function SongListView() {
  const { songs, tree } = useCatalog();
  const { done, songDone } = useProgress();
  const states = songStates(tree, songDone);
  const all = [...songs.values()];
  const levels = [...new Set(all.map((s) => s.level))].sort((a, b) => a - b);

  return (
    <div className="space-y-8">
      {levels.map((level) => (
        <section key={level}>
          <h2 className="mb-2 text-xl font-semibold">Level {level}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {all.filter((s) => s.level === level).map((song) => {
              const state = states.get(song.id);
              const first = song.arrangements[0];
              const p = songPartProgress(done, first.requires);
              const waitingFor = song.unlocksAfter.filter((id) => states.get(id) !== 'done').map((id) => songs.get(id)?.title ?? id);
              return (
                <li key={song.id}>
                  <Link href={`/songs/${song.id}`} className={`block h-full rounded-xl border bg-white p-4 hover:shadow ${state === 'done' ? 'border-green-400' : state === 'available' ? 'border-amber-300' : 'border-stone-200 opacity-80'}`}>
                    <p className="font-semibold">{song.title}</p>
                    <p className="text-sm text-stone-600">{song.artist} · {song.key}</p>
                    {song.outline ? (
                      <p className="mt-2 text-sm text-stone-500">Write-up coming soon</p>
                    ) : (
                      <p className="mt-2 text-sm">
                        {state === 'done' ? '✓ You can play it' : `${first.title}: ${p.done}/${p.total} skills`}
                      </p>
                    )}
                    {state === 'locked' && waitingFor.length > 0 && (
                      <p className="mt-1 text-xs text-stone-500">Comes after {waitingFor.join(', ')}</p>
                    )}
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
