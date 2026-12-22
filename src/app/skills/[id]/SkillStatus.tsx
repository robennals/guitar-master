'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useCatalog } from '@/components/CatalogProvider';
import { MarkDoneButton, SkillLinks } from '@/components/SkillBits';
import { useProgress } from '@/progress/ProgressProvider';
import { missingPrerequisites, nextLessons } from '@/tree/state';

/** Prerequisites with their state, plus the mark-done button (locked until the prerequisites are done) and, once done, the next lesson. */
export function SkillStatus({ skillId, compact = false }: { skillId: string; compact?: boolean }) {
  const { skills, tree } = useCatalog();
  const { done } = useProgress();
  const skill = skills.get(skillId)!;
  const missing = done.has(skillId) ? [] : missingPrerequisites(tree, done, skillId);

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <MarkDoneButton skillId={skillId} />
        {done.has(skillId) ? (
          <NextLesson />
        ) : (
          <span className="text-stone-600">
            {missing.length > 0 ? <>To unlock this, first mark done: <SkillLinks ids={missing} /></> : 'Mastered this? Marking it done unlocks what comes next.'}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      {missing.length > 0 && (
        <div className="mb-4 rounded-xl bg-stone-100 p-4">
          <p className="font-semibold text-stone-700">🔒 Locked</p>
          <p className="text-sm text-stone-600">
            You can read this lesson, but you can mark it done only after these skills: <SkillLinks ids={missing} />
          </p>
        </div>
      )}
      {skill.requires.length > 0 && (
        <p className="mb-4 text-sm text-stone-600">
          Builds on:{' '}
          {skill.requires.map((r, i) => (
            <span key={r}>
              {i > 0 && ', '}
              <Link className={`font-medium underline decoration-stone-300 underline-offset-2 hover:decoration-stone-500 ${done.has(r) ? 'text-emerald-700' : ''}`} href={`/skills/${r}`}>
                {skills.get(r)?.title ?? r}
              </Link>
              {done.has(r) && ' ✓'}
            </span>
          ))}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <MarkDoneButton skillId={skillId} />
        {done.has(skillId) && <NextLesson />}
      </div>
    </div>
  );
}

/** A button to the lesson to do next: the same one the home page puts first. */
function NextLesson() {
  const { skills, tree } = useCatalog();
  const { done } = useProgress();
  const next = nextLessons(tree, skills, done).at(0);
  if (!next) return null;
  return (
    <Link
      href={`/skills/${next.id}`}
      className="inline-flex min-h-11 items-center gap-1 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 shadow-sm shadow-amber-500/30 transition hover:bg-amber-400"
    >
      Next lesson: {next.title}
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}
