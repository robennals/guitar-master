'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { fullTabAnchor } from '@/content/full-tab';
import { DEPTHS, DEPTH_LABELS, type Link as TabLink } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';
import { songPartProgress } from '@/tree/state';

/**
 * The ways to play a song (easiest first) and the ways to go deeper, each with its skills and a "done" toggle.
 * Each way to play it links to full tabs, here or elsewhere, that need only its listed skills, and names the chords (`newChords`, by
 * arrangement) that no lesson teaches first, so it never looks playable without them.
 */
export function SongParts({ songId, newChords }: { songId: string; newChords: Record<string, string[]> }) {
  const { songs, skills } = useCatalog();
  const { done, songDone, snapshot, apply } = useProgress();
  const song = songs.get(songId)!;
  const isTarget = (part: string) => snapshot.targets.some((t) => t.songId === songId && t.part === part);

  const Part = ({ part, title, requires, tabs = [], fullTabHref, doneLabel }: { part: string; title: string; requires: string[]; tabs?: TabLink[]; fullTabHref?: string; doneLabel: string }) => {
    const p = songPartProgress(done, requires);
    const partDone = songDone.has(`${songId}:${part}`);
    return (
      <li className={`rounded-2xl border bg-white p-5 shadow-sm ${partDone ? 'border-emerald-300' : 'border-stone-200'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold">{title}</h3>
          <span className="text-sm tabular-nums text-stone-500">{p.total ? `${p.done}/${p.total} skills done` : 'No extra skills needed'}</span>
        </div>
        {requires.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2 text-sm">
            {requires.map((id) => (
              <li key={id}>
                <Link href={`/skills/${id}`} className={`inline-block rounded-full px-2.5 py-1 transition ${done.has(id) ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-stone-50 text-stone-700 ring-1 ring-stone-200 hover:ring-stone-300'}`}>
                  {done.has(id) && '✓ '}{skills.get(id)?.title ?? id}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {newChords[part]?.length > 0 && (
          <p className="mt-2 text-sm text-stone-700"><span className="font-medium">New chords, taught below:</span> {newChords[part].join(', ')}</p>
        )}
        {tabs.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {tabs.map((t) => (
              <li key={t.url}>
                <a className="inline-block rounded-full bg-white px-3 py-1.5 font-medium text-stone-700 ring-1 ring-stone-200 transition hover:ring-stone-300" href={t.url} target="_blank" rel="noreferrer">
                  Full tab: {t.label} ↗
                </a>
              </li>
            ))}
          </ul>
        )}
        {fullTabHref && (
          <a className="mt-3 inline-block rounded-full bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-amber-400" href={fullTabHref}>
            Play the full tab ↓
          </a>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-semibold transition ${partDone ? 'border border-emerald-300 bg-emerald-50 text-emerald-800' : 'bg-stone-900 text-white hover:bg-stone-700'}`}
            onClick={() => apply({ kind: 'songPart', songId, part, done: !partDone })}
          >
            {partDone ? `✓ ${doneLabel} (undo)` : doneLabel}
          </button>
          {p.done < p.total && (
            <Link className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-medium text-violet-800 ring-1 ring-violet-200 transition hover:bg-violet-50" href={`/skills?target=${songId}:${part}`}>
              Show my path
            </Link>
          )}
          <button
            type="button"
            className="min-h-11 rounded-full px-4 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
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
        <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">Ways to play it</h2>
        <ol className="space-y-3">
          {song.arrangements.map((a) => (
            <Part key={a.id} part={a.id} title={a.title} requires={a.requires} tabs={a.tabs} fullTabHref={song.publicDomain && `#${fullTabAnchor(a.id)}`} doneLabel="I can play this" />
          ))}
        </ol>
      </section>
      {depths.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">Going deeper</h2>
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
