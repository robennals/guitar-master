'use client';
import Link from 'next/link';
import { useCatalog } from '@/components/CatalogProvider';
import { MarkDoneButton } from '@/components/SkillBits';
import { useProgress } from '@/progress/ProgressProvider';
import { skillStates } from '@/tree/state';

/** Prerequisites with their state, plus the mark-done button. */
export function SkillStatus({ skillId, compact = false }: { skillId: string; compact?: boolean }) {
  const { skills, tree } = useCatalog();
  const { done } = useProgress();
  const skill = skills.get(skillId)!;
  const state = skillStates(tree, done).get(skillId);
  const missing = skill.requires.filter((r) => !done.has(r));

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <MarkDoneButton skillId={skillId} />
        <span className="text-stone-600">Mastered this? Marking it done unlocks what comes next.</span>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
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
      {state === 'locked' && missing.length > 0 && (
        <p className="mb-3 text-sm text-stone-600">
          Prerequisites not done yet — you can still mark this done if you already know it.
        </p>
      )}
      <MarkDoneButton skillId={skillId} />
    </div>
  );
}
