import { Suspense } from 'react';
import { SkillTreeView } from './SkillTreeView';

export const metadata = { title: 'Skills · Guitar Master' };

export default function SkillsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Skills</h1>
      <p className="mb-8 max-w-3xl text-lg text-stone-600">
        Everything you need to play, understand, improvise and write. A green tick means done; “Ready” means you can learn it next. Locked skills list what to learn first.
      </p>
      <Suspense>
        <SkillTreeView />
      </Suspense>
    </main>
  );
}
