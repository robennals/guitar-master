import { Callout, YouTube } from './Basic';
import { ChangeTimer } from './ChangeTimer';
import { ChordDiagram, ChordRow } from './ChordDiagram';
import { CleanStrums } from './CleanStrums';
import { EarQuiz } from './EarQuiz';
import { Fretboard } from './Fretboard';
import { Beats, Picture } from './Pictures';
import { StrumPattern } from './StrumPattern';
import type { WidgetName } from './names';
import { TabPlayer } from './TabPlayer';

/** Every widget a lesson can use. docs/content-guide.md documents their props. */
export const mdxComponents = {
  Beats,
  Callout,
  ChangeTimer,
  ChordDiagram,
  ChordRow,
  CleanStrums,
  EarQuiz,
  Fretboard,
  Picture,
  StrumPattern,
  TabPlayer,
  YouTube,
} satisfies Record<WidgetName, unknown>;
