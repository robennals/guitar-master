'use client';
import Link from 'next/link';
import type { SkillSummary } from '@/content/catalog';
import type { SkillState } from '@/tree/state';
import { useProgress } from '@/progress/ProgressProvider';

export const STATE_STYLES: Record<SkillState, { label: string; className: string }> = {
  done: { label: 'Done', className: 'bg-green-100 text-green-800 border-green-300' },
  available: { label: 'Ready to learn', className: 'bg-amber-50 text-amber-900 border-amber-300' },
  locked: { label: 'Needs earlier skills', className: 'bg-stone-100 text-stone-500 border-stone-200' },
};

export const AREA_LABELS: Record<string, string> = {
  foundations: 'Foundations', chords: 'Chords', rhythm: 'Rhythm', technique: 'Technique',
  lead: 'Lead', ear: 'Ear', theory: 'Theory', creativity: 'Creativity',
};

export function StatePill({ state }: { state: SkillState }) {
  const s = STATE_STYLES[state];
  return <span className={`rounded-full border px-2 py-0.5 text-xs ${s.className}`}>{s.label}</span>;
}

/** A skill as a row in a list: title, summary, state. */
export function SkillRow({ skill, state }: { skill: SkillSummary; state: SkillState }) {
  return (
    <li>
      <Link href={`/skills/${skill.id}`} className="flex items-start gap-3 rounded-lg px-3 py-2 hover:bg-white">
        <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${state === 'done' ? 'bg-green-500' : state === 'available' ? 'bg-amber-500' : 'bg-stone-300'}`} />
        <span className="flex-1">
          <span className="font-medium">{skill.title}</span>
          {skill.outline && <span className="ml-2 text-xs text-stone-500">(lesson coming soon)</span>}
          <span className="block text-sm text-stone-600">{skill.summary}</span>
        </span>
      </Link>
    </li>
  );
}

/** "Mark as done" / "Done ✓ (undo)". Works for guests and signed-in learners. */
export function MarkDoneButton({ skillId }: { skillId: string }) {
  const { done, apply, mode } = useProgress();
  const isDone = done.has(skillId);
  return (
    <button
      type="button"
      disabled={mode === 'loading'}
      className={`min-h-11 rounded-lg px-4 py-2 font-semibold ${isDone ? 'border border-green-400 bg-green-50 text-green-800' : 'bg-amber-600 text-white'}`}
      onClick={() => apply({ kind: 'skill', id: skillId, done: !isDone })}
    >
      {isDone ? 'Done ✓ (undo)' : 'Mark as done'}
    </button>
  );
}
