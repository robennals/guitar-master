import { noteName, OPEN_STRINGS } from './notes';
import { detectPitch, SILENCE_RMS } from './pitch';

/**
 * Sound check: fitting listening to the learner's room, microphone and guitar.
 */

/** However quiet the room, audio below this loudness counts as silence: it's the microphone's own hiss. */
const QUIETEST_RMS = 0.001;

/** How far the learner can turn listening's sensitivity down or up, in decibels. */
export const SENSITIVITY_RANGE = { min: -12, max: 24, step: 3 };

/**
 * The loudness below which audio counts as silence. In a room whose
 * background noise (an RMS level) was measured while nobody played, it's a few
 * times that, so steady hum and chatter don't count as notes, while a quiet
 * room lets quiet playing through. The learner's `sensitivityDb` then lowers
 * it (or, if negative, raises it).
 */
export function silenceFor(noiseRms: number | null, sensitivityDb = 0): number {
  const measured = noiseRms === null ? SILENCE_RMS : Math.max(QUIETEST_RMS, noiseRms * 3);
  return measured * 10 ** (-sensitivityDb / 20);
}

/** How noisy a room is, from its background noise (RMS). */
export function noiseLevel(noiseRms: number): 'quiet' | 'some' | 'noisy' {
  if (noiseRms < 0.003) return 'quiet';
  if (noiseRms < 0.02) return 'some';
  return 'noisy';
}

/** A heard pitch as the nearest note and how far off it is: what a tuner shows. */
export function tunerReading(midi: number): { name: string; midi: number; cents: number } {
  const nearest = Math.round(midi);
  return { name: noteName(nearest), midi: nearest, cents: Math.round((midi - nearest) * 100) };
}

/** How clearly a tuner must hear one pitch. Low E is the least clear string: a phone's microphone barely picks up its lowest frequencies. */
const TUNER_CLARITY = 0.8;

/**
 * The pitch (MIDI, with a fraction) of a string being tuned, or null if none is clear. Listens to all of
 * `samples` rather than just the latest, and to quieter sound than grading does, because low strings need both.
 */
export function tunerPitch(samples: Float32Array, sampleRate: number, silence: number): number | null {
  const pitch = detectPitch(samples, sampleRate, silence / 2);
  return pitch && pitch.clarity >= TUNER_CLARITY ? pitch.midi : null;
}

/** The open string (alphaTex number, 1 = high E) nearest a pitch, however far out of tune it is, and by how many cents. */
export function nearestString(midi: number): { string: number; cents: number } {
  const [string, open] = Object.entries(OPEN_STRINGS).reduce((best, next) => (Math.abs(midi - next[1]) < Math.abs(midi - best[1]) ? next : best));
  return { string: Number(string), cents: Math.round((midi - open) * 100) };
}

/** The open string (alphaTex number, 1 = high E) a heard pitch is closest to, if within half a semitone of one. */
export function openStringNear(midi: number): { string: number; cents: number } | null {
  for (const [string, open] of Object.entries(OPEN_STRINGS)) {
    const off = midi - open;
    if (Math.abs(off) < 0.5) return { string: Number(string), cents: Math.round(off * 100) };
  }
  return null;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Strings this far (in cents) from the rest of the guitar sound out of tune. */
export const OUT_OF_TUNE_CENTS = 12;

export interface TuningCheck {
  /** How far the guitar as a whole is from concert pitch, in cents: the middle of the strings' readings. */
  offsetCents: number;
  /** Strings out of tune with the rest of the guitar, and by how much (positive is sharp). */
  outOfTune: { string: number; cents: number }[];
}

/**
 * From each open string's reading (cents from concert pitch), how the guitar
 * is tuned. A guitar can be in tune with itself but a little flat overall —
 * listening allows for that — while a string out of tune with the others
 * needs tuning, as it will sound wrong against any recording.
 */
export function checkTuning(stringCents: ReadonlyMap<number, number>): TuningCheck | null {
  if (stringCents.size === 0) return null;
  const offsetCents = Math.round(median([...stringCents.values()]));
  const outOfTune = [...stringCents]
    .map(([string, cents]) => ({ string, cents: cents - offsetCents }))
    .filter((s) => Math.abs(s.cents) > OUT_OF_TUNE_CENTS)
    .sort((a, b) => b.string - a.string);
  return { offsetCents, outOfTune };
}
