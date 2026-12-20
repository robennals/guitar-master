import type { ComponentProps } from 'react';
import type { ChangeTimer } from '@/widgets/ChangeTimer';
import type { EarQuiz } from '@/widgets/EarQuiz';
import type { YouTube } from '@/widgets/Basic';
import { describeAppItem } from './lesson-parts';

/** Left on paper where a widget that only works in the app (quiz, timer, video) was. */
export function AppOnlyNote({ widget, props }: { widget: string; props: Record<string, unknown> }) {
  const item = describeAppItem(widget, props);
  return (
    <p className="app-only-note my-3 border-l-4 border-stone-400 pl-3 text-sm italic text-stone-600">
      In the app: {item?.label ?? widget}. See the “Use the app for” box at the top.
    </p>
  );
}

export const PrintEarQuiz = (props: ComponentProps<typeof EarQuiz>) => <AppOnlyNote widget="EarQuiz" props={{ ...props }} />;
export const PrintChangeTimer = (props: ComponentProps<typeof ChangeTimer>) => <AppOnlyNote widget="ChangeTimer" props={{ ...props }} />;
export const PrintYouTube = (props: ComponentProps<typeof YouTube>) => <AppOnlyNote widget="YouTube" props={{ ...props }} />;
