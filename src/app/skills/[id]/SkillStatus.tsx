'use client';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import { useCatalog } from '@/components/CatalogProvider';
import { MarkDoneButton, SkillLinks } from '@/components/SkillBits';
import { useCardSlot } from '@/lesson/card-slot';
import { useProgress } from '@/progress/ProgressProvider';
import { missingPrerequisites, nextLessons } from '@/tree/state';

/**
 * Puts the mark-done button (locked until the prerequisites are done) and,
 * once done, the next lesson in the bar at the bottom of the lesson. Shows
 * here what has to be done first, if anything.
 */
export function SkillStatus({ skillId }: { skillId: string }) {
  const { tree } = useCatalog();
  const { done } = useProgress();
  const slot = useCardSlot();
  const missing = done.has(skillId) ? [] : missingPrerequisites(tree, done, skillId);
  return (
    <>
      {slot &&
        createPortal(
          <>
            <MarkDoneButton skillId={skillId} />
            {done.has(skillId) && <NextLesson />}
          </>,
          slot,
        )}
      {missing.length > 0 && <p className="text-stone-600">To unlock this, first mark done: <SkillLinks ids={missing} /></p>}
    </>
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
      className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 shadow-sm shadow-amber-500/30 transition hover:bg-amber-400"
    >
      <span className="max-sm:sr-only">Next lesson:</span>
      <span className="truncate">{next.title}</span>
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}
