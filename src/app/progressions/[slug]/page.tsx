import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadContent } from '@/content/load';
import { numeralsText, progressionBySlug, STYLES, type Progression, type ProgressionLink } from '@/progressions/book';
import { ProgressionCard } from '../ProgressionCard';
import { ProgressionPlayer } from './ProgressionPlayer';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const progression = progressionBySlug((await params).slug);
  return { title: progression ? `${progression.name} (${numeralsText(progression)}) · Guitar Master` : 'Guitar Master' };
}

const h2 = 'mb-1 font-display text-2xl font-semibold tracking-tight';

export default async function ProgressionPage({ params }: { params: Promise<{ slug: string }> }) {
  const progression = progressionBySlug((await params).slug);
  if (!progression) notFound();
  const { skills } = loadContent();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/progressions" className="text-sm font-medium text-stone-500 hover:text-stone-900">← Chord progressions</Link>
      <header className="mt-4 mb-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{progression.name}</h1>
        <p className="mt-2 text-2xl font-medium text-amber-800">{numeralsText(progression)}</p>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="Styles">
          {progression.styles.map((s) => (
            <li key={s}>
              <Link href={`/progressions?style=${s}`} className="inline-block rounded-full bg-white px-3 py-1 font-medium text-stone-700 ring-1 ring-stone-200 hover:ring-stone-300">{STYLES[s].label}</Link>
            </li>
          ))}
        </ul>
      </header>

      <ProgressionPlayer key={progression.slug} progression={progression} />

      <div className="mb-12 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className={h2}>How it feels</h2>
          <p className="font-medium text-stone-900">{progression.feel}.</p>
          <p className="mt-2 text-stone-700">{progression.why}</p>
        </section>
        <section>
          <h2 className={h2}>Try this</h2>
          <p className="text-stone-700">{progression.tryThis}</p>
        </section>
      </div>

      <section className="mb-12">
        <h2 className={`${h2} mb-4`}>Songs that use it</h2>
        <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {progression.songs.map((s) => (
            <li key={s.title} className="px-5 py-3">
              {s.id ? <Link href={`/songs/${s.id}`} className="font-medium text-amber-700 hover:underline">{s.title}</Link> : <span className="font-medium">{s.title}</span>}
              <span className="text-stone-600"> — {s.artist}</span>
              {s.note && <span className="block text-sm text-stone-500">{s.note}</span>}
            </li>
          ))}
        </ul>
      </section>

      <RelatedProgressions title="Goes well with" blurb="Use one for the verse and another for the chorus or bridge." from={progression} links={progression.pairsWith} />
      <RelatedProgressions title="Similar progressions" blurb="Close relatives to swap in when you want a slightly different feel." from={progression} links={progression.similar} />

      <section>
        <h2 className={h2}>Lessons that go with it</h2>
        <p className="mb-4 text-stone-600">Why it works, and what to play over it.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {progression.lessons.map((id) => {
            const skill = skills.get(id);
            return skill && (
              <li key={id}>
                <Link href={`/skills/${id}`} className="block h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                  <span className="block font-semibold">{skill.title}</span>
                  <span className="block text-sm text-stone-600">{skill.summary}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

function RelatedProgressions({ title, blurb, from, links }: { title: string; blurb: string; from: Progression; links: ProgressionLink[] }) {
  return (
    <section className="mb-12">
      <h2 className={h2}>{title}</h2>
      <p className="mb-4 text-stone-600">{blurb}</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => {
          const other = progressionBySlug(l.slug);
          return other && <ProgressionCard key={l.slug} progression={other} relatedTo={from}>{l.why}</ProgressionCard>;
        })}
      </ul>
    </section>
  );
}
