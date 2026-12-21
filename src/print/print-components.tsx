import { mdxComponents } from '@/widgets/mdx-components';
import type { ComponentProps } from 'react';
import type { TabPlayer } from '@/widgets/TabPlayer';
import { AppOnlyNote, PrintChangeTimer, PrintEarQuiz, PrintYouTube } from './AppOnlyNote';
import { PrintTab } from './PrintTab';

/** A tab exercise on paper: drawn, unless it's a listening exercise whose tab would give the answer away. */
function paperTab(scale: number) {
  return function PaperTab({ listenOnly, tex, title, notation }: ComponentProps<typeof TabPlayer>) {
    if (listenOnly) return <AppOnlyNote widget="TabPlayer" props={{ title }} />;
    return <PrintTab tex={tex} title={title} scale={scale} notation={notation} />;
  };
}

/**
 * Lesson widgets for the printed explanation. Chord diagrams, strum patterns
 * and fretboards print as they are (their "Hear it" buttons are hidden by the
 * print stylesheet); everything that only works on screen is swapped out.
 */
export const printComponents = {
  ...mdxComponents,
  TabPlayer: paperTab(0.9),
  EarQuiz: PrintEarQuiz,
  ChangeTimer: PrintChangeTimer,
  YouTube: PrintYouTube,
} satisfies typeof mdxComponents;

/** The practice sheet: the same, with tab drawn larger for reading from a music stand. */
export const practiceComponents = { ...printComponents, TabPlayer: paperTab(1.05) } satisfies typeof mdxComponents;
