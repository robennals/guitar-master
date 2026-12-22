import { chord, QUALITIES, root, rootByPc, spellNote, type Chord, type QualityId, type Root } from '@/chords/theory';

/** Whether numerals count along the major or the natural minor scale, so VI in a minor key is written without a flat. */
export type Mode = 'major' | 'minor';

const SCALES: Record<Mode, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

const DEGREES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const UPPER_SUFFIXES: Record<string, QualityId> = { '': 'major', '7': '7', maj7: 'maj7', '9': '9' };
const LOWER_SUFFIXES: Record<string, QualityId> = { '': 'minor', '7': 'm7', 'ø7': 'm7b5' };

/** The usual spelling of each key: D♭ major but C♯ minor. */
export const KEYS: Record<Mode, Root[]> = {
  major: [root('C', 0), root('D', -1), root('D', 0), root('E', -1), root('E', 0), root('F', 0), root('F', 1), root('G', 0), root('A', -1), root('A', 0), root('B', -1), root('B', 0)],
  minor: [root('C', 0), root('C', 1), root('D', 0), root('E', -1), root('E', 0), root('F', 0), root('F', 1), root('G', 0), root('G', 1), root('A', 0), root('B', -1), root('B', 0)],
};

export interface ProgressionChord {
  numeral: string;
  /** Spelled for the key it's in, e.g. "D♭" in F minor. */
  symbol: string;
  /** The same chord as the chord book names it, which may spell the root the other way ("C♯"). */
  chord: Chord;
}

/** The chord a numeral such as "♭VII", "ii7" or "iiø7" stands for in a key. */
export function numeralToChord(numeral: string, key: Root, mode: Mode): ProgressionChord {
  const m = /^(♭?)([IV]+|[iv]+)(.*)$/.exec(numeral);
  const degree = m ? DEGREES.indexOf(m[2].toUpperCase()) : -1;
  const qualityId = m && (m[2] === m[2].toUpperCase() ? UPPER_SUFFIXES : LOWER_SUFFIXES)[m[3]];
  if (!m || degree < 0 || !qualityId) throw new Error(`Can't read the Roman numeral "${numeral}"`);
  const semitones = SCALES[mode][degree] - (m[1] ? 1 : 0);
  const quality = QUALITIES[qualityId];
  return {
    numeral,
    symbol: spellNote(key, { semitones, degree: degree + 1, label: numeral }) + quality.symbol,
    chord: chord(rootByPc(key.pc + semitones), quality),
  };
}

/** Reads a chart such as "I | V | vi IV" into bars of numerals. */
export function parseChart(chart: string): string[][] {
  return chart.split('|').map((bar) => bar.trim().split(/\s+/));
}

/** The key a progression is written in, e.g. "G" or "C♯". */
export function keyNamed(name: string, mode: Mode): Root {
  const key = KEYS[mode].find((k) => k.name === name);
  if (!key) throw new Error(`No ${mode} key called "${name}"`);
  return key;
}

/** A chart's bars as chords in a key. */
export function chartInKey(chart: string, key: Root, mode: Mode): ProgressionChord[][] {
  return parseChart(chart).map((bar) => bar.map((n) => numeralToChord(n, key, mode)));
}

export function keyName(key: Root, mode: Mode): string {
  return `${key.name} ${mode}`;
}
