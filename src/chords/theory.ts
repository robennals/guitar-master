/** One note of a chord, measured from its root. */
export interface Interval {
  semitones: number;
  /** Scale degree: 1, 3, 5, 7, 9… Decides which letter the note is spelled with. */
  degree: number;
  /** As written in chord charts: "1", "♭3", "5", "♭7". */
  label: string;
}

const INTERVALS: Record<string, [semitones: number, degree: number]> = {
  '1': [0, 1], '2': [2, 2], 'b3': [3, 3], '3': [4, 3], '4': [5, 4], 'b5': [6, 5], '5': [7, 5],
  '#5': [8, 5], '6': [9, 6], 'bb7': [9, 7], 'b7': [10, 7], '7': [11, 7], '9': [2, 9],
};

function intervals(...labels: string[]): Interval[] {
  return labels.map((l) => {
    const [semitones, degree] = INTERVALS[l];
    return { semitones, degree, label: l.replace(/b/g, '♭').replace('#', '♯') };
  });
}

export const QUALITY_IDS = [
  'major', 'minor', '5', '7', 'maj7', 'm7', 'sus2', 'sus4', '7sus4', 'add9', '6', 'm6', '9', 'dim', 'aug', 'dim7', 'm7b5',
] as const;
export type QualityId = (typeof QUALITY_IDS)[number];

export interface Quality {
  id: QualityId;
  /** Written after the root: "" for major, "m", "maj7"… */
  symbol: string;
  /** Spoken name, e.g. "minor seventh". */
  name: string;
  /** One line on what it sounds like. */
  sound: string;
  intervals: Interval[];
  /** Other ways people write it, for search. */
  aliases: string[];
}

export const QUALITIES: Record<QualityId, Quality> = {
  major: { id: 'major', symbol: '', name: 'major', sound: 'Bright and settled — the most common chord there is.', intervals: intervals('1', '3', '5'), aliases: ['maj', 'M'] },
  minor: { id: 'minor', symbol: 'm', name: 'minor', sound: 'Darker and sadder than major.', intervals: intervals('1', 'b3', '5'), aliases: ['min', '-'] },
  '5': { id: '5', symbol: '5', name: 'power chord', sound: 'Just root and fifth: neither major nor minor, made for distortion.', intervals: intervals('1', '5'), aliases: ['power'] },
  '7': { id: '7', symbol: '7', name: 'seventh', sound: 'Bluesy, restless — it wants to move to the next chord.', intervals: intervals('1', '3', '5', 'b7'), aliases: ['dom7', 'dominant 7', 'dominant seventh'] },
  maj7: { id: 'maj7', symbol: 'maj7', name: 'major seventh', sound: 'Soft, dreamy and a little jazzy.', intervals: intervals('1', '3', '5', '7'), aliases: ['M7', 'Δ', 'Δ7', 'major 7'] },
  m7: { id: 'm7', symbol: 'm7', name: 'minor seventh', sound: 'Mellow minor — smoother than a plain minor chord.', intervals: intervals('1', 'b3', '5', 'b7'), aliases: ['min7', '-7', 'minor 7'] },
  sus2: { id: 'sus2', symbol: 'sus2', name: 'suspended second', sound: 'Open and airy: no 3rd, so neither major nor minor.', intervals: intervals('1', '2', '5'), aliases: ['suspended 2'] },
  sus4: { id: 'sus4', symbol: 'sus4', name: 'suspended fourth', sound: 'Tense and hanging — it usually resolves to the major chord.', intervals: intervals('1', '4', '5'), aliases: ['sus', 'suspended 4'] },
  '7sus4': { id: '7sus4', symbol: '7sus4', name: 'seventh suspended fourth', sound: 'A 7 chord with the 3rd held up a step: open and unresolved.', intervals: intervals('1', '4', '5', 'b7'), aliases: ['7sus'] },
  add9: { id: 'add9', symbol: 'add9', name: 'added ninth', sound: 'A major chord with an extra shimmer on top.', intervals: intervals('1', '3', '5', '9'), aliases: ['add2'] },
  '6': { id: '6', symbol: '6', name: 'sixth', sound: 'Sweet and old-fashioned — think swing and surf.', intervals: intervals('1', '3', '5', '6'), aliases: ['maj6', 'major 6'] },
  m6: { id: 'm6', symbol: 'm6', name: 'minor sixth', sound: 'Minor with a mysterious, film-noir edge.', intervals: intervals('1', 'b3', '5', '6'), aliases: ['min6', 'minor 6'] },
  '9': { id: '9', symbol: '9', name: 'ninth', sound: 'A 7 chord with extra colour: funky and soulful.', intervals: intervals('1', '3', '5', 'b7', '9'), aliases: ['dom9', 'dominant 9'] },
  dim: { id: 'dim', symbol: 'dim', name: 'diminished', sound: 'Tense and unstable; it passes between chords rather than staying.', intervals: intervals('1', 'b3', 'b5'), aliases: ['°', 'o', 'diminished'] },
  aug: { id: 'aug', symbol: 'aug', name: 'augmented', sound: 'Strange and stretching — like a question mark.', intervals: intervals('1', '3', '#5'), aliases: ['+', 'augmented'] },
  dim7: { id: 'dim7', symbol: 'dim7', name: 'diminished seventh', sound: 'Spooky, suspenseful — the silent-movie villain chord.', intervals: intervals('1', 'b3', 'b5', 'bb7'), aliases: ['°7', 'o7', 'diminished 7'] },
  m7b5: { id: 'm7b5', symbol: 'm7♭5', name: 'half-diminished', sound: 'Dark and searching; the usual ii chord in a minor key.', intervals: intervals('1', 'b3', 'b5', 'b7'), aliases: ['ø', 'ø7', 'm7-5', 'half diminished', 'half-dim'] },
};

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];

export interface Root {
  /** For URLs: "c", "c-sharp", "e-flat". */
  slug: string;
  pc: number;
  letter: string;
  accidental: -1 | 0 | 1;
  /** As shown: "C♯". */
  name: string;
  /** The same note spelled the other way, if any: "D♭". */
  alias?: string;
}

export function root(letter: string, accidental: -1 | 0 | 1, alias?: string): Root {
  const pc = (NATURAL_PC[LETTERS.indexOf(letter)] + accidental + 12) % 12;
  const suffix = accidental === 1 ? '♯' : accidental === -1 ? '♭' : '';
  const slugSuffix = accidental === 1 ? '-sharp' : accidental === -1 ? '-flat' : '';
  return { slug: letter.toLowerCase() + slugSuffix, pc, letter, accidental, name: letter + suffix, alias };
}

/** One spelling per pitch: the one guitar charts use most. */
export const ROOTS: Root[] = [
  root('C', 0), root('C', 1, 'D♭'), root('D', 0), root('E', -1, 'D♯'), root('E', 0), root('F', 0),
  root('F', 1, 'G♭'), root('G', 0), root('A', -1, 'G♯'), root('A', 0), root('B', -1, 'A♯'), root('B', 0),
];

export function rootByPc(pc: number): Root {
  return ROOTS[((pc % 12) + 12) % 12];
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/**
 * The name of the note `iv` above `r`, using the letter its degree calls for
 * (so C minor has E♭, not D♯). Spellings guitarists rarely meet — E♯, C♭,
 * double sharps and flats — are swapped for the plain name of the same pitch.
 */
export function spellNote(r: Root, iv: Interval): string {
  const letterIdx = (LETTERS.indexOf(r.letter) + iv.degree - 1) % 7;
  const pc = (r.pc + iv.semitones) % 12;
  const acc = ((pc - NATURAL_PC[letterIdx] + 18) % 12) - 6;
  const letter = LETTERS[letterIdx];
  const awkward = Math.abs(acc) > 1 || (acc === 1 && (letter === 'E' || letter === 'B')) || (acc === -1 && (letter === 'C' || letter === 'F'));
  if (awkward) return acc > 0 ? SHARP_NAMES[pc] : FLAT_NAMES[pc];
  return letter + (acc === 1 ? '♯' : acc === -1 ? '♭' : '');
}

export interface Chord {
  root: Root;
  quality: Quality;
  /** For URLs: "c-sharp-m7". */
  slug: string;
  /** As written in a chart: "C♯m7". */
  symbol: string;
  /** Spoken: "C♯ minor seventh". */
  name: string;
}

export function chord(r: Root, quality: Quality): Chord {
  return {
    root: r,
    quality,
    slug: `${r.slug}-${quality.id}`,
    symbol: r.name + quality.symbol,
    name: `${r.name} ${quality.name}`,
  };
}

export function chordNotes(c: Chord): { name: string; label: string; pc: number }[] {
  return c.quality.intervals.map((iv) => ({ name: spellNote(c.root, iv), label: iv.label, pc: (c.root.pc + iv.semitones) % 12 }));
}

export function pitchClasses(c: Chord): Set<number> {
  return new Set(c.quality.intervals.map((iv) => (c.root.pc + iv.semitones) % 12));
}

function normaliseQuality(text: string): string {
  return text.replace(/♭/g, 'b').replace(/♯/g, '#').replace(/\s+/g, ' ').trim();
}

/** Every way of writing each quality, lower-cased, except the case-sensitive "M" forms. */
const QUALITY_LOOKUP = new Map<string, QualityId>();
for (const q of Object.values(QUALITIES)) {
  for (const form of [q.id, q.symbol, q.name, ...q.aliases]) {
    const n = normaliseQuality(form);
    QUALITY_LOOKUP.set(n === 'M' || n === 'M7' ? n : n.toLowerCase(), q.id);
  }
}
QUALITY_LOOKUP.set('', 'major');

/**
 * Reads a chord name as people type it: "F#m7", "Bbmaj7", "c minor",
 * "D♭ sus4", "Gsharp 7". Returns null if it isn't a chord we know.
 */
export function parseChordName(text: string): { root: Root; quality: Quality } | null {
  const m = /^\s*([A-Ga-g])\s*(#|♯|b|♭|sharp|flat)?\s*(.*)$/i.exec(text);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const accText = (m[2] ?? '').toLowerCase();
  const accidental = accText === '#' || accText === '♯' || accText === 'sharp' ? 1 : accText ? -1 : 0;
  const pc = (NATURAL_PC[LETTERS.indexOf(letter)] + accidental + 12) % 12;
  const rest = normaliseQuality(m[3]);
  const id = QUALITY_LOOKUP.get(rest) ?? QUALITY_LOOKUP.get(rest.toLowerCase());
  if (!id) return null;
  return { root: rootByPc(pc), quality: QUALITIES[id] };
}
