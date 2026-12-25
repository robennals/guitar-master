import type { ComponentProps } from 'react';
import type { YouTube } from '@/widgets/Basic';
import type { ChangeTimer } from '@/widgets/ChangeTimer';
import type { CleanStrums } from '@/widgets/CleanStrums';
import { ChordDiagram } from '@/widgets/ChordDiagram';
import type { EarQuiz } from '@/widgets/EarQuiz';

/** Left on paper where something that only works in the app was. */
export function AppOnlyNote({ children }: { children: string }) {
  return <p className="my-3 border-l-4 border-stone-400 pl-3 text-stone-600 italic">In the app: {children}.</p>;
}

export function PrintEarQuiz({ options }: ComponentProps<typeof EarQuiz>) {
  return <AppOnlyNote>{`ear quiz (${options.join(', ')})`}</AppOnlyNote>;
}

export function PrintChangeTimer({ from, to }: ComponentProps<typeof ChangeTimer>) {
  return <AppOnlyNote>{`time your changes, ${from} ↔ ${to}`}</AppOnlyNote>;
}

export function PrintYouTube({ title }: ComponentProps<typeof YouTube>) {
  return <AppOnlyNote>{`video, ${title}`}</AppOnlyNote>;
}

/** The shape, and a box to tick for each clean strum. */
export function PrintCleanStrums({ name, frets, fingers, barre, count = 10 }: ComponentProps<typeof CleanStrums>) {
  return (
    <div className="flex items-center gap-10">
      <ChordDiagram name={name} frets={frets} fingers={fingers} barre={barre} />
      <div>
        <p className="mb-2">Tick one off for each clean strum:</p>
        <p className="flex max-w-md flex-wrap gap-2">
          {Array.from({ length: count }, (_, i) => <span key={i} className="size-7 rounded border-2 border-stone-400" />)}
        </p>
      </div>
    </div>
  );
}

export function PrintMicSetup() {
  return <AppOnlyNote>set how sensitive the microphone is</AppOnlyNote>;
}

export function PrintTuner() {
  return <AppOnlyNote>use the tuner</AppOnlyNote>;
}
