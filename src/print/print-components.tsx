import type { ComponentProps } from 'react';
import { handText, obviousHand } from '@/music/hand';
import { mdxComponents } from '@/widgets/mdx-components';
import type { TabPlayer } from '@/widgets/TabPlayer';
import { AppOnlyNote, PrintChangeTimer, PrintCleanStrums, PrintEarQuiz, PrintMicSetup, PrintTuner, PrintYouTube } from './AppOnlyNote';
import { PrintTab } from './PrintTab';

/** A tab exercise on paper: drawn, unless it's a listening exercise whose tab would give the answer away. */
export function PaperTab({ listenOnly, tex, title, hand, notation }: ComponentProps<typeof TabPlayer>) {
  if (listenOnly) return <AppOnlyNote>{`listen to ${title ?? 'this one'}`}</AppOnlyNote>;
  const howToHold = handText(hand ?? obviousHand(tex) ?? '');
  return (
    <>
      {howToHold && <p className="text-sm font-medium text-stone-700">{howToHold}</p>}
      <PrintTab tex={tex} notation={notation} />
    </>
  );
}

/**
 * Lesson widgets for paper. Chord diagrams, strum patterns, fretboards and
 * pictures print as they are (their "Hear it" buttons are hidden by the print
 * stylesheet); everything that only works on screen is swapped out.
 */
export const printComponents = {
  ...mdxComponents,
  TabPlayer: PaperTab,
  CleanStrums: PrintCleanStrums,
  EarQuiz: PrintEarQuiz,
  ChangeTimer: PrintChangeTimer,
  MicSetup: PrintMicSetup,
  Tuner: PrintTuner,
  YouTube: PrintYouTube,
} satisfies typeof mdxComponents;
