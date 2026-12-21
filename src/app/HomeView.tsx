'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { SkillRow } from '@/components/SkillBits';
import { DEPTHS, DEPTH_LABELS, type Depth } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';
import { learningOrder, requiredForPart, skillStates, songPartProgress, songStates } from '@/tree/state';

export function HomeView() {
  const { skills, songs, tree } = useCatalog();
  const { done, songDone, snapshot } = useProgress();
  const states = skillStates(tree, done);
  const next = learningOrder(tree, [...skills.values()])
    .map((id) => skills.get(id)!)
    .filter((s) => states.get(s.id) === 'available' && !s.outline)
    .slice(0, 5);
  const songState = songStates(tree, songDone);
  const nextSongs = [...songs.values()].filter((s) => songState.get(s.id) === 'available' && !s.outline).sort((a, b) => a.level - b.level).slice(0, 3);
  const isDepth = (p: string): p is Depth => (DEPTHS as readonly string[]).includes(p);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-semibold">Learn guitar properly</h1>
        <p className="mt-2 max-w-2xl text-lg text-stone-600">
          Not just playing songs — understanding them well enough to improvise, write your own, and work songs out by ear.
          {done.size === 0 && ' Start at the beginning, or mark off anything you already know.'}
        </p>
        <p className="mt-2 text-sm text-stone-500">{done.size} of {skills.size} skills done.</p>
      </section>

      {snapshot.targets.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Your goals</h2>
          <ul className="space-y-2">
            {snapshot.targets.map((t) => {
              const song = songs.get(t.songId);
              if (!song) return null;
              const part = isDepth(t.part) ? { depth: t.part } : { arrangement: t.part };
              const p = songPartProgress(done, requiredForPart(tree, t.songId, part));
              const label = isDepth(t.part) ? DEPTH_LABELS[t.part] : song.arrangements.find((a) => a.id === t.part)?.title;
              return (
                <li key={`${t.songId}:${t.part}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200 bg-white p-3">
                  <span><Link className="font-medium hover:underline" href={`/songs/${song.id}`}>{song.title}</Link> — {label}</span>
                  <span className="flex items-center gap-3 text-sm">
                    {p.done}/{p.total} skills
                    <Link className="text-violet-800 underline" href={`/skills?target=${t.songId}:${t.part}`}>Path</Link>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-xl font-semibold">Up next</h2>
        {next.length ? <ul>{next.map((s) => <SkillRow key={s.id} skill={s} state="available" />)}</ul> : <p className="text-stone-600">Nothing ready right now — more lessons are coming.</p>}
        <Link href="/skills" className="mt-2 inline-block text-amber-800 underline">See the whole skill tree</Link>
      </section>

      {nextSongs.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-semibold">Songs to work on</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {nextSongs.map((s) => (
              <li key={s.id}>
                <Link href={`/songs/${s.id}`} className="block rounded-xl border border-amber-300 bg-white p-3 hover:shadow">
                  <span className="font-medium">{s.title}</span>
                  <span className="block text-sm text-stone-600">{s.artist}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
