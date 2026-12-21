'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { MarkDoneButton, SkillLinks } from '@/components/SkillBits';
import { useProgress } from '@/progress/ProgressProvider';
import { missingPrerequisites } from '@/tree/state';

/** Prerequisites with their state, plus the mark-done button (locked until the prerequisites are done). */
export function SkillStatus({ skillId, compact = false }: { skillId: string; compact?: boolean }) {
  const { skills, tree } = useCatalog();
  const { done } = useProgress();
  const skill = skills.get(skillId)!;
  const missing = done.has(skillId) ? [] : missingPrerequisites(tree, done, skillId);

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <MarkDoneButton skillId={skillId} />
        <span className="text-stone-600">
          {missing.length > 0 ? <>To unlock this, first mark done: <SkillLinks ids={missing} /></> : 'Mastered this? Marking it done unlocks what comes next.'}
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      {missing.length > 0 && (
        <div className="mb-3 rounded-lg border border-stone-300 bg-stone-50 p-3">
          <p className="font-semibold text-stone-700">🔒 Locked</p>
          <p className="text-sm text-stone-600">
            You can read this lesson, but you can mark it done only after these skills: <SkillLinks ids={missing} />
          </p>
        </div>
      )}
      {skill.requires.length > 0 && (
        <p className="mb-3 text-sm text-stone-700">
          Builds on:{' '}
          {skill.requires.map((r, i) => (
            <span key={r}>
              {i > 0 && ', '}
              <Link className={`underline ${done.has(r) ? 'text-green-700' : ''}`} href={`/skills/${r}`}>
                {skills.get(r)?.title ?? r}
              </Link>
              {done.has(r) && ' ✓'}
            </span>
          ))}
        </p>
      )}
      <MarkDoneButton skillId={skillId} />
    </div>
  );
}
