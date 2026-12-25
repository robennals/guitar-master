'use client';
import Link from 'next/link';
import type { SkillSummary } from '@/content/catalog';
import { AREA_LABELS } from '@/content/types';
import { AREA_STYLES, AreaBadge } from '@/components/areas';
import { Check, Lock } from 'lucide-react';
import { missingPrerequisites, type SkillState } from '@/tree/state';
import { useCatalog } from '@/components/CatalogProvider';
import { useProgress } from '@/progress/ProgressProvider';

/** Links to skills by id, comma-separated. */
export function SkillLinks({ ids }: { ids: string[] }) {
  const { skills } = useCatalog();
  return ids.map((id, i) => (
    <span key={id}>
      {i > 0 && ', '}
      <Link className="font-medium text-stone-700 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-500" href={`/skills/${id}`}>{skills.get(id)?.title ?? id}</Link>
    </span>
  ));
}

/** The real tunes a lesson has you playing, if any. */
export function Tunes({ skill, className }: { skill: SkillSummary; className?: string }) {
  if (!skill.tunes.length) return null;
  return <span className={className}>You’ll play: {skill.tunes.join(', ')}</span>;
}

/** A skill as a row in a list: title, summary, state; locked skills also say what to learn first. */
export function SkillRow({ skill, state, showArea = false }: { skill: SkillSummary; state: SkillState; showArea?: boolean }) {
  const { tree } = useCatalog();
  const { done } = useProgress();
  const missing = state === 'locked' ? missingPrerequisites(tree, done, skill.id) : [];
  return (
    <li className="flex items-start gap-4 px-4 py-3.5 transition-colors hover:bg-stone-50">
      <span className={`relative mt-0.5 ${state === 'locked' ? 'opacity-50 grayscale' : ''}`}>
        <AreaBadge area={skill.area} />
        {state === 'done' && (
          <span className="absolute -right-1.5 -bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
            <Check strokeWidth={3} className="h-3 w-3" />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link href={`/skills/${skill.id}`} className={`font-medium hover:underline ${state === 'locked' ? 'text-stone-500' : 'text-stone-900'}`}>
            {skill.title}
          </Link>
          {showArea && <span className={`text-xs font-semibold tracking-wide uppercase ${AREA_STYLES[skill.area].text}`}>{AREA_LABELS[skill.area]}</span>}
          {state === 'locked' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-500">
              <Lock className="h-3 w-3" />Locked
            </span>
          )}
          {state === 'available' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">Ready</span>}
          {skill.outline && <span className="text-xs text-stone-400">(lesson coming soon)</span>}
        </div>
        <span className="mt-0.5 block text-sm text-stone-600">{skill.summary}</span>
        <Tunes skill={skill} className="mt-0.5 block text-sm font-medium text-stone-700" />
        {missing.length > 0 && (
          <span className="mt-1 block text-sm text-stone-500">First learn: <SkillLinks ids={missing} /></span>
        )}
      </div>
    </li>
  );
}

/**
 * "Mark as done" / "Done ✓ (undo)". Works for guests and signed-in learners.
 * A skill can only be marked done once its prerequisites are; undoing is always allowed.
 */
export function MarkDoneButton({ skillId, onDone }: { skillId: string; onDone?: () => void }) {
  const { tree } = useCatalog();
  const { done, apply, mode } = useProgress();
  const isDone = done.has(skillId);
  const locked = !isDone && missingPrerequisites(tree, done, skillId).length > 0;
  return (
    <button
      type="button"
      disabled={mode === 'loading' || locked}
      className={`min-h-11 rounded-full px-5 py-2 font-semibold transition ${
        isDone
          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
          : locked
            ? 'cursor-not-allowed border border-stone-200 bg-stone-100 text-stone-400'
            : 'bg-amber-500 text-stone-950 shadow-sm shadow-amber-500/30 hover:bg-amber-400'
      }`}
      onClick={() => {
        void apply({ kind: 'skill', id: skillId, done: !isDone });
        if (!isDone) onDone?.();
      }}
    >
      {isDone ? 'Done ✓ (undo)' : locked ? 'Locked' : 'Mark as done'}
    </button>
  );
}
