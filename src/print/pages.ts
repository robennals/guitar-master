import type { ExerciseCard, ExplainCard, Lesson } from '@/lesson/cards';

/** One sheet of a printed lesson. */
export interface PrintPage {
  /** Explanations read before the exercise (or, on the last page, after the final one). */
  explanations: ExplainCard[];
  /** Missing on the last page, which has the checklist instead. */
  exercise?: ExerciseCard;
}

/** A page for each exercise, with the explanations leading up to it at the top, then one for the checklist. */
export function printPages(lesson: Lesson): PrintPage[] {
  const pages: PrintPage[] = [];
  let explanations: ExplainCard[] = [];
  for (const card of lesson.cards) {
    if (card.kind === 'explain') {
      explanations.push(card);
      continue;
    }
    pages.push({ explanations, exercise: card });
    explanations = [];
  }
  return [...pages, { explanations }];
}
