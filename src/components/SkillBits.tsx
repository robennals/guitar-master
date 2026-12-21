'use client';
import Link from 'next/link';
import type { SkillSummary } from '@/content/catalog';
import { AREA_LABELS } from '@/content/types';
import { missingPrerequisites, type SkillState } from '@/tree/state';
import { useCatalog } from '@/components/CatalogProvider';
import { useProgress } from '@/progress/ProgressProvider';

/** Links to skills by id, comma-separated. */
export function SkillLinks({ ids }: { ids: string[] }) {
  const { skills } = useCatalog();
  return ids.map((id, i) => (
    <span key={id}>
      {i > 0 && ', '}
      <Link className="underline" href={`/skills/${id}`}>{skills.get(id)?.title ?? id}</Link>
    </span>
  ));
}

/** A skill as a row in a list: title, summary, state; locked skills also say what to learn first. */
export function SkillRow({ skill, state, showArea = false }: { skill: SkillSummary; state: SkillState; showArea?: boolean }) {
  const { tree } = useCatalog();
  const { done } = useProgress();
  const missing = state === 'locked' ? missingPrerequisites(tree, done, skill.id) : [];
  return (
    <li className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-white">
      <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${state === 'done' ? 'bg-green-500' : state === 'available' ? 'bg-amber-500' : 'bg-stone-300'}`} />
      <div className="flex-1">
        <Link href={`/skills/${skill.id}`} className={`font-medium hover:underline ${state === 'locked' ? 'text-stone-500' : ''}`}>
          {skill.title}
        </Link>
        {showArea && <span className="ml-2 text-xs uppercase tracking-wide text-stone-500">{AREA_LABELS[skill.area]}</span>}
        {state === 'locked' && <span className="ml-2 rounded-full border border-stone-300 bg-stone-100 px-2 py-0.5 text-xs text-stone-600">Locked</span>}
        {skill.outline && <span className="ml-2 text-xs text-stone-500">(lesson coming soon)</span>}
        <span className="block text-sm text-stone-600">{skill.summary}</span>
        {missing.length > 0 && (
          <span className="block text-sm text-stone-500">First learn: <SkillLinks ids={missing} /></span>
        )}
      </div>
    </li>
  );
}

/**
 * "Mark as done" / "Done ✓ (undo)". Works for guests and signed-in learners.
 * A skill can only be marked done once its prerequisites are; undoing is always allowed.
 */
export function MarkDoneButton({ skillId }: { skillId: string }) {
  const { tree } = useCatalog();
  const { done, apply, mode } = useProgress();
  const isDone = done.has(skillId);
  const locked = !isDone && missingPrerequisites(tree, done, skillId).length > 0;
  return (
    <button
      type="button"
      disabled={mode === 'loading' || locked}
      className={`min-h-11 rounded-lg px-4 py-2 font-semibold ${
        isDone
          ? 'border border-green-400 bg-green-50 text-green-800'
          : locked
            ? 'cursor-not-allowed border border-stone-300 bg-stone-100 text-stone-500'
            : 'bg-amber-600 text-white'
      }`}
      onClick={() => apply({ kind: 'skill', id: skillId, done: !isDone })}
    >
      {isDone ? 'Done ✓ (undo)' : locked ? 'Locked' : 'Mark as done'}
    </button>
  );
}
