/**
 * Working out which notes are in a short stretch of microphone audio.
 *
 * Single notes use the YIN pitch detector, which is reliable for one note at
 * a time and rarely confuses a note with the same note an octave away.
 * Chords use the spectrum: a note counts as present when there is energy at
 * its pitch and the pitches of its first few overtones.
 */

/** The lowest and highest notes a guitar in standard tuning plays (low E open to the 24th fret on high E). */
export const LOWEST_MIDI = 40;
export const HIGHEST_MIDI = 88;

export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** A frequency as a MIDI note number, with a fraction for how far it is between notes. */
export function freqToMidi(freq: number): number {
  return 69 + 12 * Math.log2(freq / 440);
}

/** The loudness of `samples`: the root mean square of the signal. */
export function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}

/**
 * Below this loudness, audio counts as silence: quiet enough for a guitar a
 * metre or two from a laptop. Setting up the microphone (MicSetup) fits it to the room and the player.
 */
export const SILENCE_RMS = 0.004;

export interface DetectedPitch {
  /** MIDI note number, with a fraction for notes slightly sharp or flat. */
  midi: number;
  /** 0–1: how clearly the audio has one pitch. */
  clarity: number;
}

/**
 * The pitch of a single note in `samples`, or null for silence (quieter than
 * `silence`, an RMS level) or audio with no clear pitch. Needs at least twice
 * the period of the lowest note (about 25 ms; 2048 samples at 48 kHz is plenty).
 */
export function detectPitch(samples: Float32Array, sampleRate: number, silence = SILENCE_RMS): DetectedPitch | null {
  if (rms(samples) < silence) return null;
  const window = Math.floor(samples.length / 2);
  // Search a little beyond the guitar's range, so a slightly flat low E is still found.
  const minLag = Math.floor(sampleRate / midiToFreq(HIGHEST_MIDI + 2));
  const maxLag = Math.min(window, Math.ceil(sampleRate / midiToFreq(LOWEST_MIDI - 2)));
  // The YIN "cumulative mean normalised difference": low where the audio repeats after `lag` samples.
  const diff = new Float32Array(maxLag + 1);
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const d = samples[i] - samples[i + lag];
      sum += d * d;
    }
    diff[lag] = sum;
  }
  const norm = new Float32Array(maxLag + 1);
  norm[0] = 1;
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    running += diff[lag];
    norm[lag] = running === 0 ? 1 : (diff[lag] * lag) / running;
  }
  const threshold = 0.2;
  let lag = -1;
  for (let t = Math.max(2, minLag); t < maxLag; t++) {
    if (norm[t] < threshold) {
      while (t + 1 < maxLag && norm[t + 1] < norm[t]) t++;
      lag = t;
      break;
    }
  }
  if (lag < 0) return null;
  // Fit a parabola through the dip for a lag between whole samples.
  const a = norm[lag - 1];
  const b = norm[lag];
  const c = norm[lag + 1];
  const denom = a - 2 * b + c;
  const exact = denom === 0 ? lag : lag + (a - c) / (2 * denom);
  return { midi: freqToMidi(sampleRate / exact), clarity: 1 - b };
}

/** Magnitudes of the frequencies in `samples` (whose length must be a power of two), after a Hann window. */
export function spectrum(samples: Float32Array): Float32Array {
  const n = samples.length;
  if (n & (n - 1)) throw new Error(`spectrum needs a power-of-two length, not ${n}`);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = samples[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  // In-place radix-2 FFT.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const step = (-2 * Math.PI) / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < size / 2; k++) {
        const wr = Math.cos(step * k);
        const wi = Math.sin(step * k);
        const a = start + k;
        const b = a + size / 2;
        const tr = re[b] * wr - im[b] * wi;
        const ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
  const mags = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) mags[i] = Math.hypot(re[i], im[i]);
  return mags;
}

/** Whether a frequency in a spectrum is louder than those just below and above it, so not just the edge of a neighbouring note's. */
function isPeak(mags: Float32Array, bin: number): boolean {
  return mags[bin] >= mags[bin - 1] && mags[bin] >= (mags[bin + 1] ?? 0);
}

/** How much each overtone counts. A guitar's low strings have weak fundamentals, so the next few count nearly as much. */
const HARMONIC_WEIGHTS = [1, 1, 0.8, 0.6, 0.5, 0.4];

interface Salience {
  /** The summed energy of the peaks at a note's pitch and overtones, within a third of a semitone of each. */
  total: number;
  /** The share of that from the 1st, 3rd and 5th: the overtones the same note an octave up doesn't have. */
  oddShare: number;
}

function salience(mags: Float32Array, binHz: number, midi: number): Salience {
  const f0 = midiToFreq(midi);
  const spread = 2 ** (0.33 / 12);
  let total = 0;
  let odd = 0;
  HARMONIC_WEIGHTS.forEach((weight, i) => {
    const target = f0 * (i + 1);
    const lo = Math.max(1, Math.floor(target / spread / binHz));
    const hi = Math.min(mags.length - 1, Math.ceil((target * spread) / binHz));
    let loudest = lo;
    for (let bin = lo; bin <= hi; bin++) if (mags[bin] > mags[loudest]) loudest = bin;
    const peak = isPeak(mags, loudest) ? mags[loudest] : 0;
    total += weight * peak;
    if (i % 2 === 0) odd += weight * peak;
  });
  return { total, oddShare: total === 0 ? 0 : odd / total };
}

/** A note's strength is capped at this when it may really be a neighbouring note, or the same note an octave up. */
export const DOUBTFUL_STRENGTH = 0.2;

/** What a stretch of audio holds, ready to ask about any note. */
export interface Hearing {
  /** The single pitch heard, if the audio has one clear pitch. */
  pitch: DetectedPitch | null;
  /** How strongly a note shows in the audio, relative to the strongest guitar note in it (1), or 0 in silence. */
  strength(midi: number): number;
}

export interface HearOptions {
  /** RMS level below which audio counts as silence. */
  silence?: number;
  /** How far the guitar as a whole is tuned from concert pitch (A = 440 Hz), in cents; -20 is a little flat. */
  tuningCents?: number;
}

/**
 * Analyses one frame of microphone audio. `samples` must be a power-of-two
 * length; 8192 at 44.1 or 48 kHz separates neighbouring notes well enough
 * for chords. The pitch detector only looks at the most recent part.
 *
 * Pitches are reported, and notes looked for, relative to the guitar's own
 * tuning: on a guitar tuned 20 cents flat, a flat A counts as an A.
 */
export function hear(samples: Float32Array, sampleRate: number, { silence = SILENCE_RMS, tuningCents = 0 }: HearOptions = {}): Hearing {
  if (rms(samples) < silence) return { pitch: null, strength: () => 0 };
  const shift = tuningCents / 100;
  const recent = samples.subarray(Math.max(0, samples.length - 4096));
  const raw = detectPitch(recent, sampleRate, silence);
  const pitch = raw && { ...raw, midi: raw.midi - shift };
  const mags = spectrum(samples);
  const binHz = sampleRate / samples.length;
  const cache = new Map<number, Salience>();
  const at = (midi: number) => {
    let value = cache.get(midi);
    if (value === undefined) cache.set(midi, (value = salience(mags, binHz, midi + shift)));
    return value;
  };
  let strongest = 0;
  for (let midi = LOWEST_MIDI; midi <= HIGHEST_MIDI; midi++) strongest = Math.max(strongest, at(midi).total);
  return {
    pitch,
    strength: (midi) => {
      if (strongest === 0) return 0;
      const own = at(midi);
      const relative = own.total / strongest;
      // A low note a semitone away is too close to tell apart by its peaks alone, so this note must stand out from its neighbours.
      const standsOut = own.total >= 1.2 * Math.max(at(midi - 1).total, at(midi + 1).total);
      // The note an octave up shares every other overtone, so some energy must be in the ones it lacks.
      const notOctaveUp = own.oddShare >= 0.25;
      return standsOut && notOctaveUp ? relative : Math.min(relative, DOUBTFUL_STRENGTH);
    },
  };
}
