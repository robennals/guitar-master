/** What the strings are called, in the order chord shapes list them. */
export const STRING_NAMES = ['low E', 'A', 'D', 'G', 'B', 'high E'];
/** The open strings' MIDI notes, in the same order. */
export const OPEN_STRINGS_MIDI = [40, 45, 50, 55, 59, 64];

/** A chord shape on six strings, low E first. */
export interface ChordSpec {
  strings: (number | 'x')[];
  fingers: (number | null)[];
  /** The fret shown at the top of a chord box (1 = the nut). */
  baseFret: number;
}

function splitSpec(spec: string): string[] {
  return spec.includes('-') ? spec.split('-') : spec.split('');
}

/**
 * Reads a chord shape such as "x32010" (one character per string, low E first)
 * or "x-x-10-10-10-x" (dashes, for frets above 9). Fingers use the same form,
 * with 0 or x meaning "no finger".
 */
export function parseChordSpec(frets: string, fingers?: string): ChordSpec {
  const parts = splitSpec(frets.trim());
  if (parts.length !== 6) throw new Error(`Chord "${frets}" must give 6 strings`);
  const strings = parts.map((p) => {
    if (p === 'x' || p === 'X') return 'x' as const;
    const n = Number(p);
    if (!Number.isInteger(n) || n < 0 || n > 24) throw new Error(`Chord "${frets}" has a bad fret "${p}"`);
    return n;
  });
  const fingerParts = fingers ? splitSpec(fingers.trim()) : [];
  if (fingers && fingerParts.length !== 6) throw new Error(`Fingers "${fingers}" must give 6 strings`);
  const fingerNums = Array.from({ length: 6 }, (_, i) => {
    const n = Number(fingerParts[i]);
    return fingerParts[i] && n > 0 ? n : null;
  });
  const fretted = strings.filter((s): s is number => typeof s === 'number' && s > 0);
  const baseFret = fretted.length && Math.max(...fretted) > 4 ? Math.min(...fretted) : 1;
  return { strings, fingers: fingerNums, baseFret };
}

/** alphaTex notes for the played strings, low to high: "3.5 2.4 ..." (alphaTex numbers strings 1 = high E). */
function playedNotes(spec: ChordSpec): string[] {
  return spec.strings.flatMap((fret, i) => (fret === 'x' ? [] : [`${fret}.${6 - i}`]));
}

/** The whole chord strummed down once. */
export function chordToAlphaTex(spec: ChordSpec, tempo = 80): string {
  return `\\tempo ${tempo} . (${playedNotes(spec).join(' ')}).1{bd}`;
}

/** One string of the chord, by index (0 = low E). Muted strings have no note. */
export function stringToAlphaTex(spec: ChordSpec, index: number, tempo = 80): string | null {
  const fret = spec.strings[index];
  if (fret === 'x') return null;
  return `\\tempo ${tempo} . ${fret}.${6 - index}.2`;
}

/**
 * A one-bar strum pattern: 8 slots (eighth notes) or 16 (sixteenths) of
 * D (down), U (up) or - (miss). Upstrokes catch only the top four strings.
 */
export function strumToAlphaTex(pattern: string, spec: ChordSpec, tempo: number): string {
  const slots = pattern.trim().split('');
  if (slots.length !== 8 && slots.length !== 16) throw new Error(`Strum pattern "${pattern}" needs 8 or 16 slots`);
  const duration = slots.length === 8 ? 8 : 16;
  return `\\tempo ${tempo} . ${slots.map((s) => strumBeat(s, spec, duration)).join(' ')} |`;
}

/** One slot of a strum pattern played on a chord. */
function strumBeat(slot: string, spec: ChordSpec, duration: 8 | 16): string {
  const all = playedNotes(spec);
  if (slot === 'D') return `(${all.join(' ')}).${duration}{bd}`;
  if (slot === 'U') return `(${all.slice(-4).join(' ')}).${duration}{bu}`;
  if (slot === '-') return `r.${duration}`;
  throw new Error(`Strum pattern slot "${slot}" must be D, U or -`);
}

/** Eighth-note slots in each bar of `barsToAlphaTex`. */
export const SLOTS_PER_BAR = 8;

/** Which chord of a bar is sounding at an eighth-note slot, when the bar is shared equally between its chords. */
export function chordAtSlot(slot: number, chordsInBar: number): number {
  return Math.floor((slot * chordsInBar) / SLOTS_PER_BAR);
}

/** Bars of one or more chords each, strummed with an 8-slot pattern that repeats every bar. */
export function barsToAlphaTex(bars: ChordSpec[][], pattern: string, tempo: number, swing = false): string {
  const slots = pattern.split('');
  if (slots.length !== SLOTS_PER_BAR) throw new Error(`Strum pattern "${pattern}" needs ${SLOTS_PER_BAR} slots`);
  const tex = bars.map((bar) => slots.map((s, i) => strumBeat(s, bar[chordAtSlot(i, bar.length)], 8)).join(' '));
  return `\\tempo ${tempo} . ${swing ? '\\tf triplet8th ' : ''}${tex.join(' | ')} |`;
}
