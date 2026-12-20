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

export function chordToAlphaTex(spec: ChordSpec, opts: { strum: 'down' | 'arpeggio'; tempo?: number }): string {
  const notes = playedNotes(spec);
  const head = `\\tempo ${opts.tempo ?? 80} .`;
  if (opts.strum === 'down') return `${head} (${notes.join(' ')}).1{bd}`;
  return `${head} ${notes.map((n) => `${n}.8`).join(' ')} (${notes.join(' ')}).4{bd}`;
}

/**
 * A one-bar strum pattern: 8 slots (eighth notes) or 16 (sixteenths) of
 * D (down), U (up) or - (miss). Upstrokes catch only the top four strings.
 */
export function strumToAlphaTex(pattern: string, spec: ChordSpec, tempo: number): string {
  const slots = pattern.trim().split('');
  if (slots.length !== 8 && slots.length !== 16) throw new Error(`Strum pattern "${pattern}" needs 8 or 16 slots`);
  const duration = slots.length === 8 ? 8 : 16;
  const all = playedNotes(spec);
  const top = all.slice(-4);
  const beats = slots.map((s) => {
    if (s === 'D') return `(${all.join(' ')}).${duration}{bd}`;
    if (s === 'U') return `(${top.join(' ')}).${duration}{bu}`;
    if (s === '-') return `r.${duration}`;
    throw new Error(`Strum pattern "${pattern}" can only use D, U and -`);
  });
  return `\\tempo ${tempo} . ${beats.join(' ')} |`;
}
