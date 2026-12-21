'use client';
import Link from 'next/link';
import { AREA_STYLES, AreaBadge, AreaIcon } from '@/components/areas';
import { useCatalog } from '@/components/CatalogProvider';
import { ChevronRight } from 'lucide-react';
import { ProgressBar } from '@/components/ProgressBar';
import { SongCover } from '@/components/SongCover';
import type { SkillSummary } from '@/content/catalog';
import { AREAS, AREA_LABELS, DEPTH_LABELS, isDepth } from '@/content/types';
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
  const songsPlayed = [...songState.values()].filter((s) => s === 'done').length;
  const [featured, ...later] = next;

  return (
    <div className="space-y-12">
      <Hero featured={featured} doneCount={done.size} total={skills.size} songsPlayed={songsPlayed} goals={snapshot.targets.length} />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section>
          <SectionHeading title="Up next" action={{ href: '/skills', label: 'See the whole skill tree' }} />
          {featured ? (
            <div className="space-y-3">
              <FeaturedSkill skill={featured} />
              {later.length > 0 && (
                <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
                  {later.map((s) => (
                    <li key={s.id}>
                      <Link href={`/skills/${s.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-stone-50">
                        <AreaBadge area={s.area} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-stone-900">{s.title}</span>
                          <span className="block truncate text-sm text-stone-500">{s.summary}</span>
                        </span>
                        <ChevronRight className="h-5 w-5 shrink-0 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-stone-500" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-stone-300 p-6 text-stone-600">Nothing ready right now — more lessons are coming.</p>
          )}
        </section>

        <section>
          <SectionHeading title="Your goals" />
          {snapshot.targets.length > 0 ? (
            <ul className="space-y-3">
              {snapshot.targets.map((t) => {
                const song = songs.get(t.songId);
                if (!song) return null;
                const part = isDepth(t.part) ? { depth: t.part } : { arrangement: t.part };
                const p = songPartProgress(done, requiredForPart(tree, t.songId, part));
                const label = isDepth(t.part) ? DEPTH_LABELS[t.part] : song.arrangements.find((a) => a.id === t.part)?.title;
                return (
                  <li key={`${t.songId}:${t.part}`} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <SongCover song={song} className="h-12 w-12 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <Link className="block truncate font-semibold hover:underline" href={`/songs/${song.id}`}>{song.title}</Link>
                        <span className="block truncate text-sm text-stone-500">{label}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <ProgressBar done={p.done} total={p.total} className="bg-violet-500" />
                      <span className="shrink-0 text-xs font-medium tabular-nums text-stone-500">{p.done}/{p.total} skills</span>
                    </div>
                    <Link className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-violet-700 hover:text-violet-900" href={`/skills?target=${t.songId}:${t.part}`}>
                      Path <ChevronRight className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white/50 p-5 text-sm text-stone-600">
              <p className="font-medium text-stone-800">Aim for a song</p>
              <p className="mt-1">Pick a song you want to play and make it a goal. We&apos;ll show the skills that get you there.</p>
              <Link href="/songs" className="mt-3 inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-900">
                Browse songs <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      </div>

      <AreaProgress />

      {nextSongs.length > 0 && (
        <section>
          <SectionHeading title="Songs to work on" action={{ href: '/songs', label: 'All songs' }} />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nextSongs.map((s) => {
              const p = songPartProgress(done, s.arrangements[0].requires);
              return (
                <li key={s.id}>
                  <Link href={`/songs/${s.id}`} className="group flex h-full items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                    <SongCover song={s} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.title}</span>
                      <span className="block truncate text-sm text-stone-500">{s.artist}</span>
                      <span className="mt-2 flex items-center gap-2">
                        <ProgressBar done={p.done} total={p.total} />
                        <span className="shrink-0 text-xs tabular-nums text-stone-500">{p.done}/{p.total}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function SectionHeading({ title, action }: { title: string; action?: { href: string; label: string } }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      {action && (
        <Link href={action.href} className="inline-flex items-center gap-0.5 text-sm font-medium text-amber-700 hover:text-amber-900">
          {action.label} <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/** The dark banner at the top: where the learner is and the one thing to do next. */
function Hero({ featured, doneCount, total, songsPlayed, goals }: { featured?: SkillSummary; doneCount: number; total: number; songsPlayed: number; goals: number }) {
  const fresh = doneCount === 0;
  return (
    <section className="relative overflow-hidden rounded-3xl bg-stone-950 text-white shadow-xl">
      <div className="absolute inset-0 bg-radial-[at_15%_0%] from-amber-500/25 via-transparent to-transparent" aria-hidden />
      <div className="relative grid gap-10 p-8 sm:p-10 md:grid-cols-[1fr_auto] md:items-center lg:p-12">
        <div>
          <p className="text-sm font-semibold tracking-widest text-amber-400 uppercase">{fresh ? 'Welcome' : 'Welcome back'}</p>
          <h1 className="mt-3 font-display text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">Learn guitar properly</h1>
          <p className="mt-4 max-w-xl text-lg text-stone-300">
            Not just playing songs — understanding them well enough to improvise, write your own, and work songs out by ear.
            {fresh && ' Start at the beginning, or mark off anything you already know.'}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {featured && (
              <Link
                href={`/skills/${featured.id}`}
                className="group inline-flex items-center gap-2 rounded-full bg-amber-500 px-6 py-3 font-semibold text-stone-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
              >
                {fresh ? 'Start your first lesson' : `Continue: ${featured.title}`}
                <ChevronRight className="h-5 w-5 transition group-hover:translate-x-0.5" />
              </Link>
            )}
            <Link href="/songs" className="rounded-full px-5 py-3 font-medium text-stone-200 ring-1 ring-white/20 transition hover:bg-white/10">
              Browse songs
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-6 md:flex-col md:gap-5">
          <ProgressRing done={doneCount} total={total} />
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-center md:gap-x-8">
            <div>
              <dt className="text-xs text-stone-400">Songs played</dt>
              <dd className="font-display text-2xl font-semibold">{songsPlayed}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-400">Goals</dt>
              <dd className="font-display text-2xl font-semibold">{goals}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const frac = total ? done / total : 0;
  return (
    <div className="relative h-32 w-32 shrink-0 sm:h-36 sm:w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="8" className="text-white/10" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke="url(#gm-ring)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)} className="transition-[stroke-dashoffset] duration-700"
        />
        <defs>
          <linearGradient id="gm-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbbf24" />
            <stop offset="1" stopColor="#f97316" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-semibold tabular-nums">{done}</span>
        <span className="text-xs text-stone-400">of {total} skills</span>
      </div>
    </div>
  );
}

/** One tile per area of the tree, showing how much of it is done. */
function AreaProgress() {
  const { skills } = useCatalog();
  const { done } = useProgress();
  const all = [...skills.values()];
  return (
    <section>
      <SectionHeading title="Your progress" action={{ href: '/skills', label: 'All skills' }} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {AREAS.map((area) => {
          const inArea = all.filter((s) => s.area === area);
          const doneInArea = inArea.filter((s) => done.has(s.id)).length;
          return (
            <li key={area}>
              <Link href={`/skills?area=${area}`} className="group block h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className={AREA_STYLES[area].text}><AreaIcon area={area} /></span>
                  <span className="text-xs font-medium tabular-nums text-stone-500">{doneInArea}/{inArea.length}</span>
                </div>
                <p className="mt-3 mb-2 font-medium">{AREA_LABELS[area]}</p>
                <ProgressBar done={doneInArea} total={inArea.length} className={AREA_STYLES[area].bar} track="bg-stone-100" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The very next lesson, given pride of place. */
function FeaturedSkill({ skill }: { skill: SkillSummary }) {
  return (
    <Link href={`/skills/${skill.id}`} className="group relative block overflow-hidden rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:shadow-md">
      <div className={`absolute inset-y-0 left-0 w-1 ${AREA_STYLES[skill.area].bar}`} aria-hidden />
      <div className="flex items-start gap-4">
        <AreaBadge area={skill.area} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
            <span className={AREA_STYLES[skill.area].text}>{AREA_LABELS[skill.area]}</span> · Level {skill.level}
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tracking-tight">{skill.title}</p>
          <p className="mt-1 text-stone-600">{skill.summary}</p>
          <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition group-hover:bg-stone-700">
            Start lesson <ChevronRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
