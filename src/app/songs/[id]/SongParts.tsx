'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { DEPTHS, DEPTH_LABELS } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';
import { songPartProgress } from '@/tree/state';

/** The ways to play a song (easiest first) and the ways to go deeper, each with its skills and a "done" toggle. */
export function SongParts({ songId }: { songId: string }) {
  const { songs, skills } = useCatalog();
  const { done, songDone, snapshot, apply } = useProgress();
  const song = songs.get(songId)!;
  const isTarget = (part: string) => snapshot.targets.some((t) => t.songId === songId && t.part === part);

  const Part = ({ part, title, requires, doneLabel }: { part: string; title: string; requires: string[]; doneLabel: string }) => {
    const p = songPartProgress(done, requires);
    const partDone = songDone.has(`${songId}:${part}`);
    return (
      <li className={`rounded-xl border bg-white p-4 ${partDone ? 'border-green-400' : 'border-stone-200'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold">{title}</h3>
          <span className="text-sm text-stone-600">{p.total ? `${p.done}/${p.total} skills done` : 'No extra skills needed'}</span>
        </div>
        {requires.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {requires.map((id) => (
              <li key={id}>
                <Link href={`/skills/${id}`} className={`inline-block rounded-full border px-2 py-0.5 ${done.has(id) ? 'border-green-300 bg-green-50 text-green-800' : 'border-stone-300'}`}>
                  {done.has(id) && '✓ '}{skills.get(id)?.title ?? id}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={`min-h-11 rounded-lg px-3 py-2 text-sm font-semibold ${partDone ? 'border border-green-400 bg-green-50 text-green-800' : 'border border-stone-300'}`}
            onClick={() => apply({ kind: 'songPart', songId, part, done: !partDone })}
          >
            {partDone ? `✓ ${doneLabel} (undo)` : doneLabel}
          </button>
          {p.done < p.total && (
            <Link className="min-h-11 rounded-lg border border-violet-300 px-3 py-2 text-sm text-violet-800" href={`/skills?target=${songId}:${part}&view=list`}>
              Show my path
            </Link>
          )}
          <button
            type="button"
            className="min-h-11 rounded-lg px-3 py-2 text-sm text-stone-600 underline"
            onClick={() => apply({ kind: 'target', songId, part, on: !isTarget(part) })}
          >
            {isTarget(part) ? 'Remove from my goals' : 'Make this a goal'}
          </button>
        </div>
      </li>
    );
  };

  const depths = DEPTHS.filter((d) => song.depths[d].length > 0);
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-2 text-xl font-semibold">Ways to play it</h2>
        <ol className="space-y-3">
          {song.arrangements.map((a) => (
            <Part key={a.id} part={a.id} title={a.title} requires={a.requires} doneLabel="I can play this" />
          ))}
        </ol>
      </section>
      {depths.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Going deeper</h2>
          <ol className="space-y-3">
            {depths.map((d) => (
              <Part key={d} part={d} title={DEPTH_LABELS[d]} requires={song.depths[d]} doneLabel="I can do this" />
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
