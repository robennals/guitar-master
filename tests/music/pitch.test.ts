import { describe, expect, test } from 'vitest';
import { detectPitch, hear, midiToFreq } from '@/music/pitch';
import { seededRng } from '@/music/ear';

const RATE = 48000;

/**
 * A plucked-string-like tone: overtones falling off as 1/n, a weak
 * fundamental on low notes (as on a real guitar), random phases, and a
 * little background noise.
 */
function guitar(midis: number[], { length = 8192, noise = 0.002, cents = 0, seed = 1 } = {}): Float32Array {
  const rng = seededRng(seed);
  const out = new Float32Array(length);
  for (const midi of midis) {
    const f0 = midiToFreq(midi) * 2 ** (cents / 1200);
    for (let h = 1; h <= 8; h++) {
      const f = f0 * h;
      if (f > RATE / 2) break;
      const amp = (h === 1 && midi < 52 ? 0.4 : 1) / h;
      const phase = rng() * 2 * Math.PI;
      for (let i = 0; i < length; i++) out[i] += 0.05 * amp * Math.sin((2 * Math.PI * f * i) / RATE + phase);
    }
  }
  for (let i = 0; i < length; i++) out[i] += noise * (rng() * 2 - 1);
  return out;
}

describe('detectPitch', () => {
  test.each([40, 45, 52, 57, 64, 76, 88])('finds MIDI note %i', (midi) => {
    const found = detectPitch(guitar([midi], { length: 4096 }), RATE);
    expect(found?.midi).toBeCloseTo(midi, 0);
    expect(found!.clarity).toBeGreaterThan(0.75);
  });

  test('reports a slightly flat note as slightly flat', () => {
    const found = detectPitch(guitar([57], { length: 4096, cents: -30 }), RATE);
    expect(found!.midi).toBeGreaterThan(56.6);
    expect(found!.midi).toBeLessThan(56.8);
  });

  test('hears nothing in near-silence', () => {
    expect(detectPitch(guitar([], { length: 4096 }), RATE)).toBeNull();
  });
});

describe('hear: chord notes', () => {
  // Open C major: C3 E3 G3 C4 E4.
  const cMajor = [48, 52, 55, 60, 64];

  test('every note of a strummed chord shows strongly', () => {
    const heard = hear(guitar(cMajor), RATE);
    for (const midi of cMajor) expect(heard.strength(midi)).toBeGreaterThanOrEqual(0.35);
  });

  test('notes a semitone from the chord notes do not', () => {
    const heard = hear(guitar(cMajor), RATE);
    for (const midi of [49, 53, 56, 61]) expect(heard.strength(midi)).toBeLessThan(0.35);
  });

  test('a note missing from the chord does not show strongly', () => {
    // E major (E2 B2 E3 G#3 B3 E4) with the G# left out.
    const heard = hear(guitar([40, 47, 52, 59, 64]), RATE);
    expect(heard.strength(56)).toBeLessThan(0.35);
    expect(heard.strength(47)).toBeGreaterThanOrEqual(0.35);
  });

  test('the same note an octave up is doubtful, not strong', () => {
    // E3 alone, asked about E2.
    expect(hear(guitar([52]), RATE).strength(40)).toBeLessThanOrEqual(0.2);
  });

  test('silence holds no notes', () => {
    const heard = hear(guitar([]), RATE);
    expect(heard.pitch).toBeNull();
    expect(heard.strength(60)).toBe(0);
  });
});

describe('hear: fitting the room and the guitar', () => {
  test('on a guitar tuned flat overall, a flat note is reported as the note it was meant to be', () => {
    const heard = hear(guitar([57], { cents: -40 }), RATE, { tuningCents: -40 });
    expect(heard.pitch!.midi).toBeCloseTo(57, 1);
  });

  test('chord notes are looked for at the guitar’s own tuning', () => {
    const flatChord = guitar([48, 52, 55], { cents: -45 });
    const allowed = hear(flatChord, RATE, { tuningCents: -45 });
    for (const midi of [48, 52, 55]) expect(allowed.strength(midi)).toBeGreaterThanOrEqual(0.35);
  });

  test('a raised silence level ignores background noise', () => {
    const noise = guitar([], { noise: 0.02 });
    expect(hear(noise, RATE).strength(60)).toBeGreaterThan(0);
    expect(hear(noise, RATE, { silence: 0.03 }).strength(60)).toBe(0);
  });
});

