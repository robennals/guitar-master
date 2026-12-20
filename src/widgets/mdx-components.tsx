import { Callout, YouTube } from './Basic';
import { ChangeTimer } from './ChangeTimer';
import { ChordDiagram, ChordRow } from './ChordDiagram';
import { EarQuiz } from './EarQuiz';
import { Fretboard } from './Fretboard';
import { StrumPattern } from './StrumPattern';
import type { WidgetName } from './names';
import { TabPlayer } from './TabPlayer';

/** Every widget a lesson can use. docs/content-guide.md documents their props. */
export const mdxComponents = {
  Callout,
  ChangeTimer,
  ChordDiagram,
  ChordRow,
  EarQuiz,
  Fretboard,
  StrumPattern,
  TabPlayer,
  YouTube,
} satisfies Record<WidgetName, unknown>;
