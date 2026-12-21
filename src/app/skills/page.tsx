import { Suspense } from 'react';
import { SkillTreeView } from './SkillTreeView';

export const metadata = { title: 'Skills · Guitar Master' };

export default function SkillsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-3xl font-semibold">Skills</h1>
      <p className="mb-6 text-stone-600">
        Everything you need to play, understand, improvise and write. Green is done, amber is ready to learn next. Locked skills list what to learn first.
      </p>
      <Suspense>
        <SkillTreeView />
      </Suspense>
    </main>
  );
}
