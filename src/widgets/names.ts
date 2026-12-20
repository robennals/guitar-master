/** Every component a lesson may use. mdx-components.tsx must provide exactly these. */
export const WIDGET_NAMES = [
  'Callout', 'ChangeTimer', 'ChordDiagram', 'ChordRow', 'EarQuiz', 'Fretboard', 'PracticeSheet', 'StrumPattern', 'TabPlayer', 'YouTube',
] as const;

export type WidgetName = (typeof WIDGET_NAMES)[number];
