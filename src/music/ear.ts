import { OPEN_STRINGS } from './notes';

export type QuizKind = 'chord-quality' | 'interval' | 'chord-change';

export interface Question {
  tex: string;
  answer: string;
}

const CHORD_QUALITIES: Record<string, number[]> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  'dominant 7': [0, 4, 7, 10],
  'major 7': [0, 4, 7, 11],
  'minor 7': [0, 3, 7, 10],
};

const INTERVALS: Record<string, number> = {
  'minor 2nd': 1, 'major 2nd': 2, 'minor 3rd': 3, 'major 3rd': 4, 'perfect 4th': 5, tritone: 6,
  'perfect 5th': 7, 'minor 6th': 8, 'major 6th': 9, 'minor 7th': 10, 'major 7th': 11, octave: 12,
};

const DEGREES: Record<string, { offset: number; quality: 'major' | 'minor' }> = {
  I: { offset: 0, quality: 'major' }, ii: { offset: 2, quality: 'minor' }, iii: { offset: 4, quality: 'minor' },
  IV: { offset: 5, quality: 'major' }, V: { offset: 7, quality: 'major' }, vi: { offset: 9, quality: 'minor' },
};

/** Small deterministic random number generator (mulberry32), for repeatable tests. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(items: T[], rng: () => number): T => items[Math.floor(rng() * items.length)];
const randInt = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1));

/** The items in a random order (Fisher–Yates). */
export function shuffled<T>(items: T[], rng: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(0, i, rng);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A chord voiced upwards from the A string: root on string 5, next tones on strings 4, 3, 2. */
function voiceFromA(rootFret: number, intervals: number[]): string[] {
  const rootMidi = OPEN_STRINGS[5] + rootFret;
  return intervals.map((iv, i) => {
    const string = 5 - i;
    return `${rootMidi + iv - OPEN_STRINGS[string]}.${string}`;
  });
}

function lookup<T>(table: Record<string, T>, option: string): T {
  const value = table[option];
  if (value === undefined) throw new Error(`Unknown quiz option "${option}"`);
  return value;
}

/** Makes one ear-training question: the sound to play (alphaTex) and the right answer. */
export function makeQuestion(kind: QuizKind, options: string[], rng: () => number = Math.random): Question {
  const known: Record<string, unknown> = kind === 'chord-quality' ? CHORD_QUALITIES : kind === 'interval' ? INTERVALS : DEGREES;
  options.forEach((o) => lookup(known, o));
  const answer = pick(options, rng);

  if (kind === 'chord-quality') {
    const notes = voiceFromA(randInt(5, 9, rng), CHORD_QUALITIES[answer]);
    return { answer, tex: `\\tempo 90 . ${notes.map((n) => `${n}.8`).join(' ')} (${notes.join(' ')}).2{bd} |` };
  }

  if (kind === 'interval') {
    const root = randInt(0, 5, rng);
    const top = root + INTERVALS[answer];
    return { answer, tex: `\\tempo 80 . ${root}.6.4 ${top}.6.4 ${root}.6.4 ${top}.6.4 |` };
  }

  const key = randInt(3, 7, rng);
  const chord = (degree: string) => {
    const d = DEGREES[degree];
    return voiceFromA(key + d.offset, CHORD_QUALITIES[d.quality]).join(' ');
  };
  return { answer, tex: `\\tempo 80 . (${chord('I')}).2{bd} (${chord(answer)}).2{bd} |` };
}
