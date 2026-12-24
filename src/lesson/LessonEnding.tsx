'use client';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SkillLinks, Tunes } from '@/components/SkillBits';
import type { Video } from '@/content/types';
import { useCatalog } from '@/components/CatalogProvider';
import { useProgress } from '@/progress/ProgressProvider';
import { missingPrerequisites, nextLessons, unlockedBy } from '@/tree/state';

export interface EndingLink {
  href: string;
  label: string;
}

/** The card after a lesson's last exercise: what to be able to do before marking it done. */
export function LessonChecklist({ skillId, checklist, videos }: { skillId: string; checklist: ReactNode; videos: Video[] }) {
  const { tree } = useCatalog();
  const { done } = useProgress();
  const missing = done.has(skillId) ? [] : missingPrerequisites(tree, done, skillId);
  return (
    <div className="mx-auto grid min-h-full max-w-6xl content-center items-start gap-x-12 gap-y-6 py-4 short:grid-cols-1 short:gap-y-3 short:py-1 landscape:not-short:grid-cols-[5fr_4fr]">
      <div>
        <h2 className="mb-4 font-display text-4xl font-semibold tracking-tight max-sm:mb-3 max-sm:text-2xl short:mb-1 short:text-xl">Can you do this?</h2>
        <div className="card-text text-lg leading-relaxed max-sm:text-base max-sm:leading-snug short:text-[0.95rem] short:leading-snug">{checklist}</div>
        {missing.length > 0 && <p className="mt-4 text-stone-600">To unlock this, first mark done: <SkillLinks ids={missing} /></p>}
      </div>
      <div className="grid gap-5 text-sm">
        <VideoList videos={videos} />
      </div>
    </div>
  );
}

/** The card after a lesson is marked done: the lesson to do next, and what else has opened up. */
export function NextUp({ skillId, title, onLeave }: { skillId: string; title: string; onLeave: () => void }) {
  const { skills, songs, tree } = useCatalog();
  const { done } = useProgress();
  const next = nextLessons(tree, skills, done).at(0);
  const unlocked = unlockedBy(tree, skills, done, skillId);
  const others = unlocked.lessons.filter((s) => s.id !== next?.id);
  const newSongs = unlocked.songIds.flatMap((id) => songs.get(id) ?? []);
  return (
    <div className="mx-auto grid min-h-full max-w-3xl content-center gap-6 py-4 max-sm:gap-5 short:gap-3 short:py-1">
      <p className="font-medium text-emerald-700">✓ {title} is done</p>
      {next ? (
        <section>
          <h2 className="font-display text-4xl font-semibold tracking-tight max-sm:text-3xl short:text-xl">Next: {next.title}</h2>
          <p className="mt-2 text-lg text-stone-600 max-sm:text-base short:mt-0 short:text-sm">{next.summary}</p>
          <Tunes skill={next} className="mt-1 block font-medium" />
          <Link href={`/skills/${next.id}`} onClick={onLeave} className="mt-4 inline-flex min-h-12 items-center gap-1 rounded-full bg-amber-500 px-6 text-lg font-semibold text-stone-950 shadow-sm shadow-amber-500/30 transition hover:bg-amber-400 max-sm:w-full max-sm:justify-center short:mt-2 short:min-h-11 short:text-base">
            Start the next lesson
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </Link>
        </section>
      ) : (
        <h2 className="font-display text-4xl font-semibold tracking-tight">That was the last lesson</h2>
      )}
      <LinkList title="Also unlocked" links={others.map((s) => ({ href: `/skills/${s.id}`, label: s.title }))} onLeave={onLeave} />
      {newSongs.length > 0 && (
        <section>
          <h3 className={LIST_TITLE}>{newSongs.length === 1 ? 'New song you can play' : 'New songs you can play'}</h3>
          <ul className="flex flex-wrap gap-2 text-sm">
            {newSongs.map((song) => (
              <li key={song.id}>
                <Link href={`/songs/${song.id}`} onClick={onLeave} className="inline-flex min-h-11 items-center rounded-xl bg-white px-3 ring-1 ring-stone-200 hover:ring-stone-400">
                  <span className="font-medium">{song.title}</span>
                  <span className="ml-1.5 text-stone-500">{song.artist}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const LIST_TITLE = 'mb-1 text-xs font-semibold tracking-wider text-stone-500 uppercase';

export function LinkList({ title, links, onLeave }: { title: string; links: EndingLink[]; onLeave?: () => void }) {
  if (!links.length) return null;
  return (
    <section>
      <h3 className={LIST_TITLE}>{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm text-stone-700 ring-1 ring-stone-200 hover:ring-stone-400" href={l.href} onClick={onLeave}>{l.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function VideoList({ videos }: { videos: Video[] }) {
  if (!videos.length) return null;
  return (
    <section>
      <h3 className={LIST_TITLE}>Good videos on this</h3>
      <ul className="space-y-1">
        {videos.map((v) => (
          <li key={v.url}>
            <a className="inline-flex min-h-9 items-center text-stone-700 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-500" href={v.url} target="_blank" rel="noreferrer">{v.title}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
