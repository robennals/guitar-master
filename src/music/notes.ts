export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLATS: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };

/** MIDI pitch of each open string, indexed by alphaTex string number (1 = high E). */
export const OPEN_STRINGS: Record<number, number> = { 1: 64, 2: 59, 3: 55, 4: 50, 5: 45, 6: 40 };

const SCALES: Record<string, { steps: number[]; labels: string[] }> = {
  major: { steps: [0, 2, 4, 5, 7, 9, 11], labels: ['1', '2', '3', '4', '5', '6', '7'] },
  minor: { steps: [0, 2, 3, 5, 7, 8, 10], labels: ['1', '2', 'b3', '4', '5', 'b6', 'b7'] },
  dorian: { steps: [0, 2, 3, 5, 7, 9, 10], labels: ['1', '2', 'b3', '4', '5', '6', 'b7'] },
  mixolydian: { steps: [0, 2, 4, 5, 7, 9, 10], labels: ['1', '2', '3', '4', '5', '6', 'b7'] },
  'minor pentatonic': { steps: [0, 3, 5, 7, 10], labels: ['1', 'b3', '4', '5', 'b7'] },
  'major pentatonic': { steps: [0, 2, 4, 7, 9], labels: ['1', '2', '3', '5', '6'] },
  blues: { steps: [0, 3, 5, 6, 7, 10], labels: ['1', 'b3', '4', 'b5', '5', 'b7'] },
};

export function pitchClass(name: string): number {
  const i = NOTE_NAMES.indexOf((FLATS[name] ?? name) as (typeof NOTE_NAMES)[number]);
  if (i < 0) throw new Error(`Unknown note "${name}"`);
  return i;
}

export function noteName(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

export interface FretNote {
  /** alphaTex string number: 1 = high E, 6 = low E. */
  string: number;
  fret: number;
  interval: string;
  name: string;
}

/** Every note of a scale between two frets (inclusive), low E string first. */
export function notesOnFretboard(scale: string, root: string, fromFret: number, toFret: number): FretNote[] {
  const def = SCALES[scale];
  if (!def) throw new Error(`Unknown scale "${scale}" (know: ${Object.keys(SCALES).join(', ')})`);
  const rootPc = pitchClass(root);
  const notes: FretNote[] = [];
  for (let string = 6; string >= 1; string--) {
    for (let fret = fromFret; fret <= toFret; fret++) {
      const midi = OPEN_STRINGS[string] + fret;
      const step = (((midi - rootPc) % 12) + 12) % 12;
      const idx = def.steps.indexOf(step);
      if (idx >= 0) notes.push({ string, fret, interval: def.labels[idx], name: noteName(midi) });
    }
  }
  return notes;
}

/** Notes written as string:fret pairs ("6:5,5:7", 6 = low E), named but with no interval (there's no root). */
export function notesFromSpec(spec: string): FretNote[] {
  return spec.split(',').map((pair) => {
    const [string, fret] = pair.split(':').map(Number);
    return { string, fret, interval: '', name: noteName(OPEN_STRINGS[string] + fret) };
  });
}

/** "A minor pentatonic" → { root: 'A', scale: 'minor pentatonic' }. */
export function parseScaleName(full: string): { root: string; scale: string } {
  const m = /^([A-G][#b]?)\s+(.+)$/.exec(full.trim());
  if (!m) throw new Error(`Can't read scale "${full}" — write it like "A minor pentatonic"`);
  return { root: m[1], scale: m[2] };
}
