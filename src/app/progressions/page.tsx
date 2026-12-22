import Link from 'next/link';
import { Suspense } from 'react';
import { ProgressionBookView } from './ProgressionBookView';
import { PROGRESSION_GUIDE } from '@/progressions/guide';
import { loadContent } from '@/content/load';

export const metadata = { title: 'Chord progressions · Guitar Master' };

export default function ProgressionsPage() {
  const { skills } = loadContent();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Chord progressions</h1>
      <p className="mb-8 max-w-3xl text-lg text-stone-600">
        Chord progressions (also called chord sequences) that sound good, and the styles they belong to. Hear each one in any
        key, see which songs use it, and find others that go with it.
      </p>
      <Suspense>
        <ProgressionBookView />
      </Suspense>
      <section className="mt-14">
        <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">How to think about progressions</h2>
        <p className="mb-5 max-w-3xl text-stone-600">
          A progression is a starting point. These lessons explain why progressions work and how to combine them with everything else you play.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {PROGRESSION_GUIDE.map((topic) => (
            <div key={topic.title} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold">{topic.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{topic.blurb}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {topic.lessons.map((id) => (
                  <li key={id}><Link href={`/skills/${id}`} className="font-medium text-amber-700 hover:underline">{skills.get(id)?.title}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
