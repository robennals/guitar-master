/** Every component a lesson may use. mdx-components.tsx must provide exactly these. */
export const WIDGET_NAMES = [
  'Beats', 'Callout', 'ChangeTimer', 'ChordDiagram', 'ChordRow', 'CleanStrums', 'EarQuiz', 'Fretboard', 'MicSetup', 'Picture', 'PlayAlong', 'StrumPattern', 'TabPlayer', 'Tuner', 'YouTube',
] as const;

export type WidgetName = (typeof WIDGET_NAMES)[number];
