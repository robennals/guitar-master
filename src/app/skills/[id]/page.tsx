import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AREA_LABELS } from '@/content/types';
import { loadContent } from '@/content/load';
import { readLesson } from '@/lesson/cards';
import { LessonDeck, type DeckCard } from '@/lesson/LessonDeck';
import { LessonEnding, LinkList, VideoList } from '@/lesson/LessonEnding';
import { renderMdx } from '@/lib/mdx';
import { progressionsForLesson } from '@/progressions/book';
import { SkillStatus } from './SkillStatus';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const skill = loadContent().skills.get((await params).id);
  return { title: skill ? `${skill.title} · Guitar Master` : 'Guitar Master' };
}

export default async function SkillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = loadContent();
  const skill = content.skills.get(id);
  if (!skill) notFound();
  if (skill.outline) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="mb-3 font-display text-4xl font-semibold">{skill.title}</h1>
        <p className="mb-6 text-lg text-stone-600">{skill.summary}</p>
        <p>Lesson coming soon. <Link className="underline" href="/skills">Back to all skills</Link></p>
      </main>
    );
  }

  const lesson = readLesson(skill.body);
  const render = async (source: string) => (source ? renderMdx(source) : null);
  const cards = await Promise.all(
    lesson.cards.map(async (card): Promise<DeckCard> => {
      const { kind, title } = card;
      const text = await render(card.text);
      if (card.kind === 'explain') return { kind: 'explain', title, text, visual: await render(card.visual) };
      const notes = await Promise.all(card.notes.map(async (n) => ({ title: n.title, body: await render(n.source) })));
      return { kind: 'exercise', title, text, stage: await render(card.stage), chords: await render(card.chords), notes };
    }),
  );

  const skillLink = (s: { id: string; title: string }) => ({ href: `/skills/${s.id}`, label: s.title });
  const unlocks = [...content.skills.values()].filter((s) => s.requires.includes(id)).map(skillLink);
  const buildsOn = skill.requires.flatMap((r) => content.skills.get(r) ?? []).map(skillLink);
  const songs = [...content.songs.values()]
    .filter((song) => song.arrangements.some((a) => a.requires.includes(id)) || Object.values(song.depths).some((d) => d.includes(id)))
    .map((s) => ({ href: `/songs/${s.id}`, label: `${s.title} — ${s.artist}` }));
  const progressions = progressionsForLesson(id).map((s) => ({ href: `/progressions/${s.slug}`, label: s.name }));

  return (
    <LessonDeck
      skillId={id}
      title={skill.title}
      cards={cards}
      ending={<LessonEnding skillId={id} checklist={await render(lesson.done)} markDone={<SkillStatus skillId={id} />} unlocks={unlocks} songs={songs} videos={skill.videos} />}
      about={
        <div className="grid gap-5 text-sm">
          <p className="text-base text-stone-600">
            {skill.summary} <Link className="whitespace-nowrap underline" href={`/skills?area=${skill.area}`}>{AREA_LABELS[skill.area]}, level {skill.level}</Link>
          </p>
          <p><Link href={`/skills/${id}/print`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 font-medium ring-1 ring-stone-300 hover:bg-stone-100">Print / PDF</Link></p>
          <LinkList title="Builds on" links={buildsOn} />
          <LinkList title="Chord progressions" links={progressions} />
          <VideoList videos={skill.videos} />
        </div>
      }
    />
  );
}
