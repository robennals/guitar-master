'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Video } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';

export interface EndingLink {
  href: string;
  label: string;
}

interface Props {
  skillId: string;
  checklist: ReactNode;
  markDone: ReactNode;
  unlocks: EndingLink[];
  songs: EndingLink[];
  videos: Video[];
}

/** A lesson's last card: the checklist and the button to mark it done. Where it leads only shows once it is done. */
export function LessonEnding({ skillId, checklist, markDone, unlocks, songs, videos }: Props) {
  const done = useProgress().done.has(skillId);
  return (
    <div className="mx-auto grid min-h-full max-w-6xl content-center items-start gap-x-12 gap-y-6 py-4 short:grid-cols-1 short:gap-y-3 short:py-1 landscape:not-short:grid-cols-[5fr_4fr]">
      <div>
        <h2 className="mb-4 font-display text-4xl font-semibold tracking-tight max-sm:text-3xl short:mb-1 short:text-xl">Can you do this?</h2>
        <div className="card-text mb-6 text-lg leading-relaxed short:mb-3 short:text-[0.95rem] short:leading-snug">{checklist}</div>
        {markDone}
      </div>
      <div className="grid gap-5 text-sm">
        {done && <LinkList title="Unlocked" links={unlocks} />}
        {done && <LinkList title="Songs that use it" links={songs} />}
        <VideoList videos={videos} />
      </div>
    </div>
  );
}

const LIST_TITLE = 'mb-1 text-xs font-semibold tracking-wider text-stone-500 uppercase';

export function LinkList({ title, links }: { title: string; links: EndingLink[] }) {
  if (!links.length) return null;
  return (
    <section>
      <h3 className={LIST_TITLE}>{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link className="inline-flex min-h-9 items-center rounded-full bg-white px-3 text-stone-700 ring-1 ring-stone-200 hover:ring-stone-400" href={l.href}>{l.label}</Link>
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
