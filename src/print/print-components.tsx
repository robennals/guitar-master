import { mdxComponents } from '@/widgets/mdx-components';
import { PrintChangeTimer, PrintEarQuiz, PrintYouTube } from './AppOnlyNote';
import { LargePrintTab, PrintTab } from './PrintTab';

/**
 * Lesson widgets for the printed explanation. Chord diagrams, strum patterns
 * and fretboards print as they are (their "Hear it" buttons are hidden by the
 * print stylesheet); everything that only works on screen is swapped out.
 */
export const printComponents = {
  ...mdxComponents,
  TabPlayer: PrintTab,
  EarQuiz: PrintEarQuiz,
  ChangeTimer: PrintChangeTimer,
  YouTube: PrintYouTube,
} satisfies typeof mdxComponents;

/** The practice sheet: the same, with tab drawn larger for reading from a music stand. */
export const practiceComponents = { ...printComponents, TabPlayer: LargePrintTab } satisfies typeof mdxComponents;
