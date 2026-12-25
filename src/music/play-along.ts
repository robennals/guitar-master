import type { ChordSpec } from './chords';

/** One beat of a play-along: the strings struck together, as indexes into a chord shape (0 = low E). None is a silent beat. */
export type Step = number[];

/** Reads a play-along pattern: string numbers struck on each beat, 6 the thickest: "6 3 - 321". */
export function parseSteps(pattern: string): Step[] {
  return pattern
    .trim()
    .split(/\s+/)
    .map((beat) => {
      if (beat === '-') return [];
      if (!/^[1-6]+$/.test(beat)) throw new Error(`Play-along beat "${beat}" must be string numbers from 1 to 6, or -`);
      return [...beat].map((string) => 6 - Number(string)).sort((a, b) => a - b);
    });
}

/** The pattern played on a chord shape, with one beat to each step. */
export function stepsToAlphaTex(steps: Step[], spec: ChordSpec, tempo: number): string {
  const beats = steps.map((step) => {
    const notes = step.map((i) => {
      if (spec.strings[i] === 'x') throw new Error(`The play-along strikes string ${6 - i}, which the chord leaves out`);
      return `${spec.strings[i]}.${6 - i}`;
    });
    if (!notes.length) return 'r.4';
    return notes.length === 1 ? `${notes[0]}.4` : `(${notes.join(' ')}).4{bd}`;
  });
  return `\\tempo ${tempo} . \\ts ${steps.length} 4 ${beats.join(' ')} |`;
}
