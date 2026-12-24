import { parseChordSpec } from '@/music/chords';
import type { QualityId } from './theory';

/** One way to finger a chord. Strings are low E first, as in `<ChordDiagram>`. */
export interface Voicing {
  /** As `<ChordDiagram frets>` takes them: "x32010", or dashed when a fret is above 9. */
  frets: string;
  fingers: string;
  /** Fret of a barre, for the diagram. */
  barre?: number;
  /** What kind of shape this is, e.g. "Open chord" or "E-shape barre". */
  shape: string;
  /** A lesson that teaches this shape. */
  lesson?: string;
}

/** A hand-picked open-position (or otherwise special) voicing for a chord, named as in a chart. */
interface OpenVoicing {
  chord: string;
  frets: string;
  fingers: string;
  barre?: number;
  shape?: string;
  lesson?: string;
}

const OPEN = 'Open chord';
const EASY = 'Easy version';

/**
 * The chords people actually play in open position, plus a few well-known
 * easy versions of hard chords. These come first in each chord's list.
 */
export const OPEN_VOICINGS: OpenVoicing[] = [
  // C
  { chord: 'C', frets: 'x32010', fingers: '032010', lesson: 'open-chord-c' },
  { chord: 'C7', frets: 'x32310', fingers: '032410' },
  { chord: 'Cmaj7', frets: 'x32000', fingers: '032000', lesson: 'what-makes-a-chord-major-7' },
  { chord: 'Cadd9', frets: 'x32033', fingers: '021034', lesson: 'still-finger-chords' },
  { chord: 'Csus2', frets: 'x30033', fingers: '010034' },
  { chord: 'Csus4', frets: 'x33011', fingers: '034011' },
  { chord: 'C6', frets: 'x32210', fingers: '042310' },
  { chord: 'Caug', frets: 'x32110', fingers: '043120' },
  // D
  { chord: 'D', frets: 'xx0232', fingers: '000132', lesson: 'open-chord-d' },
  { chord: 'Dm', frets: 'xx0231', fingers: '000231', lesson: 'open-chord-dm' },
  { chord: 'D7', frets: 'xx0212', fingers: '000213', lesson: 'first-seventh-chords' },
  { chord: 'Dmaj7', frets: 'xx0222', fingers: '000111' },
  { chord: 'Dm7', frets: 'xx0211', fingers: '000211', lesson: 'what-makes-a-chord-minor-7' },
  { chord: 'Dsus2', frets: 'xx0230', fingers: '000130', lesson: 'sus-chords' },
  { chord: 'Dsus4', frets: 'xx0233', fingers: '000134', lesson: 'still-finger-chords' },
  { chord: 'D7sus4', frets: 'xx0213', fingers: '000214' },
  { chord: 'D5', frets: 'xx023x', fingers: '000130' },
  { chord: 'D6', frets: 'xx0202', fingers: '000102' },
  { chord: 'Dm6', frets: 'xx0201', fingers: '000201' },
  { chord: 'Ddim', frets: 'xx0131', fingers: '000132' },
  { chord: 'Daug', frets: 'xx0332', fingers: '000231' },
  { chord: 'Ddim7', frets: 'xx0101', fingers: '000102' },
  { chord: 'Dm7b5', frets: 'xx0111', fingers: '000111' },
  // E
  { chord: 'E', frets: '022100', fingers: '023100', lesson: 'open-chord-e' },
  { chord: 'Em', frets: '022000', fingers: '023000', lesson: 'open-chord-em' },
  { chord: 'E7', frets: '020100', fingers: '020100', lesson: 'first-seventh-chords' },
  { chord: 'E7', frets: '022130', fingers: '023140' },
  { chord: 'Em7', frets: '020000', fingers: '020000', lesson: 'what-makes-a-chord-minor-7' },
  { chord: 'Em7', frets: '022030', fingers: '023040' },
  { chord: 'Emaj7', frets: '021100', fingers: '031200' },
  { chord: 'Esus4', frets: '022200', fingers: '023400', lesson: 'sus-chords' },
  { chord: 'E7sus4', frets: '020200', fingers: '020300' },
  { chord: 'E5', frets: '022xxx', fingers: '012000', lesson: 'power-chords' },
  { chord: 'E6', frets: '022120', fingers: '023140' },
  { chord: 'Em6', frets: '022020', fingers: '023040' },
  { chord: 'Eadd9', frets: '024100', fingers: '024100' },
  { chord: 'E9', frets: '020102', fingers: '020104' },
  { chord: 'Eaug', frets: '032110', fingers: '043120' },
  { chord: 'Edim7', frets: '012020', fingers: '012030' },
  { chord: 'Em7b5', frets: '012030', fingers: '012040' },
  // F
  { chord: 'F', frets: 'xx3211', fingers: '003211', barre: 1, shape: EASY, lesson: 'easy-f-chord' },
  { chord: 'Fmaj7', frets: 'xx3210', fingers: '003210', lesson: 'what-makes-a-chord-major-7' },
  { chord: 'Fsus2', frets: 'xx3011', fingers: '003011' },
  // G
  { chord: 'G', frets: '320003', fingers: '320004', lesson: 'open-chord-g' },
  { chord: 'G', frets: '320003', fingers: '210003', lesson: 'g-without-the-little-finger' },
  { chord: 'G', frets: '320033', fingers: '210034', lesson: 'g-with-four-fingers' },
  { chord: 'G7', frets: '320001', fingers: '320001', lesson: 'open-seventh-chords' },
  { chord: 'Gmaj7', frets: '320002', fingers: '320001', lesson: 'what-makes-a-chord-major-7' },
  { chord: 'G6', frets: '320000', fingers: '210000' },
  { chord: 'Gsus2', frets: '300233', fingers: '100234' },
  { chord: 'Gsus4', frets: '330013', fingers: '230014' },
  { chord: 'G7sus4', frets: '330011', fingers: '340012' },
  { chord: 'Gadd9', frets: '300203', fingers: '200103' },
  { chord: 'G9', frets: '300001', fingers: '200001' },
  { chord: 'Gaug', frets: '321003', fingers: '321004' },
  { chord: 'Gm', frets: 'xx0333', fingers: '000111', barre: 3, shape: EASY },
  // A
  { chord: 'A', frets: 'x02220', fingers: '001230', lesson: 'open-chord-a' },
  { chord: 'Am', frets: 'x02210', fingers: '002310', lesson: 'open-chord-am' },
  { chord: 'A7', frets: 'x02020', fingers: '001030', lesson: 'first-seventh-chords' },
  { chord: 'Am7', frets: 'x02010', fingers: '002010', lesson: 'what-makes-a-chord-minor-7' },
  { chord: 'Amaj7', frets: 'x02120', fingers: '002130', lesson: 'what-makes-a-chord-major-7' },
  { chord: 'Asus2', frets: 'x02200', fingers: '002300' },
  { chord: 'Asus4', frets: 'x02230', fingers: '001240', lesson: 'sus-chords' },
  { chord: 'A7sus4', frets: 'x02030', fingers: '002040' },
  { chord: 'A5', frets: 'x022xx', fingers: '001200', lesson: 'power-chords' },
  { chord: 'A6', frets: 'x02222', fingers: '001111', barre: 2 },
  { chord: 'Am6', frets: 'x02212', fingers: '002314' },
  { chord: 'Aadd9', frets: 'x02420', fingers: '001420' },
  { chord: 'Adim', frets: 'x0121x', fingers: '001320' },
  { chord: 'Aaug', frets: 'x03221', fingers: '004231' },
  { chord: 'Adim7', frets: 'x01212', fingers: '001324' },
  { chord: 'Am7b5', frets: 'x01213', fingers: '001324' },
  // B and the sharps and flats
  { chord: 'B7', frets: 'x21202', fingers: '021304', lesson: 'open-seventh-chords' },
  { chord: 'Bm7', frets: 'x20202', fingers: '010203' },
  { chord: 'Bm', frets: 'xx4432', fingers: '003421', shape: EASY },
  { chord: 'Bm7b5', frets: 'x2323x', fingers: '013240', lesson: 'ii-v-i-progression' },
  { chord: 'F#m', frets: 'xx4222', fingers: '003111', barre: 2, shape: EASY },
  { chord: 'C#m', frets: 'xx2120', fingers: '002130', shape: EASY },
  { chord: 'C#m7', frets: 'x42100', fingers: '031200', shape: EASY },
  { chord: 'Bb', frets: 'xx3331', fingers: '002341', shape: EASY },
  { chord: 'Eb', frets: 'xx1343', fingers: '001243', shape: EASY },
];

/** A movable shape: frets counted from wherever the root falls on its anchor string. */
export interface Template {
  quality: QualityId;
  /** The string the shape is measured from (6 = low E). It may be muted, as in the small barre shapes. */
  anchor: 6 | 5 | 4;
  /** Fret offsets from the root's fret, low E first; null = muted. */
  offsets: (number | null)[];
  fingers: string;
  /** Index finger barres across the root's fret. */
  barre?: boolean;
  shape: string;
  lesson?: string;
}

const E_BARRE = 'E-shape barre (root on 6th string)';
const A_BARRE = 'A-shape barre (root on 5th string)';
const E_ROOT = 'Root on the 6th string';
const A_ROOT = 'Root on the 5th string';
const D_ROOT = 'Four strings, root on the 4th string (D shape)';
const SMALL = 'Small barre on the top four strings';
const POWER = 'Power chord';

/** A muted string, kept to one character so the offset rows line up. */
const _ = null;

export const TEMPLATES: Template[] = [
  // Root on the 6th string.
  { quality: 'major', anchor: 6, offsets: [0, 2, 2, 1, 0, 0], fingers: '134211', barre: true, shape: E_BARRE, lesson: 'barre-e-shape' },
  { quality: 'minor', anchor: 6, offsets: [0, 2, 2, 0, 0, 0], fingers: '134111', barre: true, shape: E_BARRE, lesson: 'barre-e-shape' },
  { quality: '7', anchor: 6, offsets: [0, 2, 0, 1, 0, 0], fingers: '131211', barre: true, shape: E_BARRE },
  { quality: 'm7', anchor: 6, offsets: [0, 2, 0, 0, 0, 0], fingers: '131111', barre: true, shape: E_BARRE, lesson: 'arpeggios-across-the-neck' },
  { quality: 'sus4', anchor: 6, offsets: [0, 2, 2, 2, 0, 0], fingers: '123411', barre: true, shape: E_BARRE },
  { quality: '7sus4', anchor: 6, offsets: [0, 2, 0, 2, 0, 0], fingers: '131411', barre: true, shape: E_BARRE },
  { quality: '5', anchor: 6, offsets: [0, 2, 2, _, _, _], fingers: '134000', shape: POWER, lesson: 'power-chords' },
  { quality: 'maj7', anchor: 6, offsets: [0, _, 1, 1, 0, _], fingers: '103420', shape: E_ROOT },
  { quality: '6', anchor: 6, offsets: [0, _, -1, 1, 0, _], fingers: '201430', shape: E_ROOT },
  { quality: 'm6', anchor: 6, offsets: [0, _, -1, 0, 0, _], fingers: '201340', shape: E_ROOT },
  { quality: '9', anchor: 6, offsets: [0, _, 0, 1, 0, 2], fingers: '201314', shape: E_ROOT },
  { quality: 'add9', anchor: 6, offsets: [0, _, _, 1, 0, 2], fingers: '200314', shape: E_ROOT },
  { quality: 'aug', anchor: 6, offsets: [0, _, 2, 1, 1, _], fingers: '104230', shape: E_ROOT },
  { quality: 'dim7', anchor: 6, offsets: [0, _, -1, 0, -1, _], fingers: '201310', shape: E_ROOT },
  { quality: 'm7b5', anchor: 6, offsets: [0, _, 0, 0, -1, _], fingers: '203410', shape: E_ROOT },
  // Root on the 5th string.
  { quality: 'major', anchor: 5, offsets: [_, 0, 2, 2, 2, 0], fingers: '013331', barre: true, shape: A_BARRE, lesson: 'barre-a-shape' },
  { quality: 'minor', anchor: 5, offsets: [_, 0, 2, 2, 1, 0], fingers: '013421', barre: true, shape: A_BARRE, lesson: 'barre-a-minor-shape' },
  { quality: '7', anchor: 5, offsets: [_, 0, 2, 0, 2, 0], fingers: '013141', barre: true, shape: A_BARRE, lesson: 'arpeggios-across-the-neck' },
  { quality: 'm7', anchor: 5, offsets: [_, 0, 2, 0, 1, 0], fingers: '013121', barre: true, shape: A_BARRE },
  { quality: 'maj7', anchor: 5, offsets: [_, 0, 2, 1, 2, 0], fingers: '013241', barre: true, shape: A_BARRE },
  { quality: 'sus2', anchor: 5, offsets: [_, 0, 2, 2, 0, 0], fingers: '013411', barre: true, shape: A_BARRE },
  { quality: 'sus4', anchor: 5, offsets: [_, 0, 2, 2, 3, 0], fingers: '012341', barre: true, shape: A_BARRE },
  { quality: '7sus4', anchor: 5, offsets: [_, 0, 2, 0, 3, 0], fingers: '013141', barre: true, shape: A_BARRE },
  { quality: '5', anchor: 5, offsets: [_, 0, 2, 2, _, _], fingers: '013400', shape: POWER, lesson: 'power-chords' },
  { quality: '6', anchor: 5, offsets: [_, 0, 2, 2, 2, 2], fingers: '013333', shape: A_ROOT },
  { quality: 'm6', anchor: 5, offsets: [_, 0, _, -1, 1, 0], fingers: '020143', shape: A_ROOT },
  { quality: '9', anchor: 5, offsets: [_, 0, -1, 0, 0, 0], fingers: '021333', shape: A_ROOT },
  { quality: 'add9', anchor: 5, offsets: [_, 0, -1, _, 0, 0], fingers: '021034', shape: A_ROOT },
  { quality: 'dim', anchor: 5, offsets: [_, 0, 1, 2, 1, _], fingers: '012430', shape: A_ROOT },
  { quality: 'aug', anchor: 5, offsets: [_, 0, -1, -2, -2, _], fingers: '043120', shape: A_ROOT },
  { quality: 'dim7', anchor: 5, offsets: [_, 0, 1, -1, 1, _], fingers: '023140', shape: A_ROOT },
  { quality: 'm7b5', anchor: 5, offsets: [_, 0, 1, 0, 1, _], fingers: '013240', shape: A_ROOT },
  // Four strings, root on the 4th string.
  { quality: 'major', anchor: 4, offsets: [_, _, 0, 2, 3, 2], fingers: '001243', shape: D_ROOT },
  { quality: 'minor', anchor: 4, offsets: [_, _, 0, 2, 3, 1], fingers: '001342', shape: D_ROOT },
  { quality: '7', anchor: 4, offsets: [_, _, 0, 2, 1, 2], fingers: '001324', shape: D_ROOT },
  { quality: 'm7', anchor: 4, offsets: [_, _, 0, 2, 1, 1], fingers: '001322', shape: D_ROOT },
  { quality: 'maj7', anchor: 4, offsets: [_, _, 0, 2, 2, 2], fingers: '001333', shape: D_ROOT },
  { quality: 'sus2', anchor: 4, offsets: [_, _, 0, 2, 3, 0], fingers: '001341', shape: D_ROOT },
  { quality: 'sus4', anchor: 4, offsets: [_, _, 0, 2, 3, 3], fingers: '001234', shape: D_ROOT },
  { quality: '7sus4', anchor: 4, offsets: [_, _, 0, 2, 1, 3], fingers: '001324', shape: D_ROOT },
  { quality: '6', anchor: 4, offsets: [_, _, 0, 2, 0, 2], fingers: '001314', shape: D_ROOT },
  { quality: 'm6', anchor: 4, offsets: [_, _, 0, 2, 0, 1], fingers: '001312', shape: D_ROOT },
  // The top four strings of the E and A shapes: the easy-F idea, anywhere on the neck.
  { quality: 'major', anchor: 6, offsets: [_, _, 2, 1, 0, 0], fingers: '003211', barre: true, shape: SMALL, lesson: 'easy-f-chord' },
  { quality: 'minor', anchor: 6, offsets: [_, _, 2, 0, 0, 0], fingers: '003111', barre: true, shape: SMALL },
  { quality: '7', anchor: 6, offsets: [_, _, 0, 1, 0, 0], fingers: '001211', barre: true, shape: SMALL },
  { quality: 'm7', anchor: 6, offsets: [_, _, 0, 0, 0, 0], fingers: '001111', barre: true, shape: SMALL },
  { quality: 'major', anchor: 5, offsets: [_, _, 2, 2, 2, 0], fingers: '002341', shape: SMALL },
  { quality: 'minor', anchor: 5, offsets: [_, _, 2, 2, 1, 0], fingers: '003421', shape: SMALL },
];

/** Pitch class of each open string, low E first. */
export const OPEN_STRING_PC = [4, 9, 2, 7, 11, 4];
const ANCHOR_INDEX = { 6: 0, 5: 1, 4: 2 } as const;
/** Shapes are kept below this fret so they stay practical. */
const HIGHEST_FRET = 15;

export function fretsToSpec(frets: (number | null)[]): string {
  const parts = frets.map((f) => (f === null ? 'x' : String(f)));
  return frets.some((f) => f !== null && f > 9) ? parts.join('-') : parts.join('');
}

/**
 * Places a movable shape so its root is `rootPc`. The fret where the root lands
 * on an open string (fret 0) is skipped — the open chords cover those — and a
 * shape that would need a fret below 1 moves up an octave.
 */
export function placeTemplate(t: Template, rootPc: number): Voicing | null {
  let r = (rootPc - OPEN_STRING_PC[ANCHOR_INDEX[t.anchor]] + 12) % 12;
  if (r === 0) return null;
  const lowest = Math.min(...t.offsets.filter((o): o is number => o !== null));
  if (r + lowest < 1) r += 12;
  const frets = t.offsets.map((o) => (o === null ? null : r + o));
  if (Math.max(...frets.filter((f): f is number => f !== null)) > HIGHEST_FRET) return null;
  return { frets: fretsToSpec(frets), fingers: t.fingers, barre: t.barre ? r : undefined, shape: t.shape, lesson: t.lesson };
}

export function openVoicing(v: OpenVoicing): Voicing {
  return { frets: v.frets, fingers: v.fingers, barre: v.barre, shape: v.shape ?? OPEN, lesson: v.lesson };
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

/**
 * A rough effort score: one point per finger, more for a barre (and more the
 * more strings it holds down), more for a wide stretch.
 */
export function difficultyScore(fretSpec: string, fingerSpec: string): number {
  const { strings, fingers } = parseChordSpec(fretSpec, fingerSpec);
  const used = new Set(fingers.filter((f): f is number => f !== null));
  let score = used.size;
  for (const finger of used) {
    const strings = fingers.flatMap((f, i) => (f === finger ? [i] : []));
    if (strings.length < 2) continue;
    const covered = strings[strings.length - 1] - strings[0] + 1;
    score += covered >= 5 ? 4 : covered >= 4 ? 3 : 1.5;
  }
  const fretted = strings.filter((f): f is number => typeof f === 'number' && f > 0);
  if (fretted.length) score += Math.max(0, Math.max(...fretted) - Math.min(...fretted) - 2);
  return score;
}

export function difficultyOf(score: number): Difficulty {
  return score <= 3 ? 'Easy' : score <= 5 ? 'Medium' : 'Hard';
}
