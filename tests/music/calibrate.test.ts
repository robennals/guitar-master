import { describe, expect, test } from 'vitest';
import { checkTuning, nearestString, noiseLevel, OUT_OF_TUNE_CENTS, openStringNear, silenceFor, tunerPitch, tunerReading } from '@/music/calibrate';
import { SILENCE_RMS } from '@/music/pitch';
import { guitar, RATE } from '../helpers/guitar-audio';

test('silence is a few times the background noise, so a quiet room lets quiet playing through', () => {
  expect(silenceFor(null)).toBe(SILENCE_RMS);
  expect(silenceFor(0.01)).toBeCloseTo(0.03);
  expect(silenceFor(0.0005)).toBeCloseTo(0.0015);
  // Never so low that the microphone's own hiss counts.
  expect(silenceFor(0)).toBe(0.001);
});

test('turning sensitivity up lets quieter playing count, and down asks for louder', () => {
  expect(silenceFor(null, 20)).toBeCloseTo(SILENCE_RMS / 10);
  expect(silenceFor(0.01, -20)).toBeCloseTo(0.3);
});

test('rooms are graded by their background noise', () => {
  expect(noiseLevel(0.001)).toBe('quiet');
  expect(noiseLevel(0.01)).toBe('some');
  expect(noiseLevel(0.05)).toBe('noisy');
});

test('a tuner reading names the nearest note and how far off it is', () => {
  expect(tunerReading(44.8)).toEqual({ name: 'A', midi: 45, cents: -20 });
  expect(tunerReading(64.1)).toEqual({ name: 'E', midi: 64, cents: 10 });
});

test('a pitch near an open string is matched to it', () => {
  expect(openStringNear(39.9)).toEqual({ string: 6, cents: -10 });
  expect(openStringNear(55.3)).toEqual({ string: 3, cents: 30 });
  expect(openStringNear(48)).toBeNull();
});

describe('checkTuning', () => {
  test('a guitar in tune with itself but flat overall has an offset and no strings to tune', () => {
    const check = checkTuning(new Map([[6, -22], [5, -18], [4, -20], [3, -21]]));
    expect(check).toEqual({ offsetCents: -20, outOfTune: [] });
  });

  test('a string out of tune with the rest is called out, relative to the rest', () => {
    const check = checkTuning(new Map([[6, 0], [5, 2], [4, -1], [3, -30], [2, 1], [1, 0]]));
    expect(check?.offsetCents).toBe(0);
    expect(check?.outOfTune).toEqual([{ string: 3, cents: -30 }]);
  });

  test('nothing measured yet', () => {
    expect(checkTuning(new Map())).toBeNull();
  });
});

test('tunes every string through a phone microphone in a noisy room, low E included', () => {
  for (const [string, midi] of [[6, 40], [5, 45], [4, 50], [3, 55], [2, 59], [1, 64]])
    for (let seed = 1; seed <= 20; seed++) {
      const heard = tunerPitch(guitar([midi], { seed, cents: -30, bassCut: 300, noise: 0.008, volume: 0.7 }), RATE, SILENCE_RMS);
      expect(heard, `string ${string}, seed ${seed}`).not.toBeNull();
      expect(nearestString(heard ?? 0).string).toBe(string);
      // Closer than the ear, or the tuning check, would call out of tune.
      expect(Math.abs(nearestString(heard ?? 0).cents + 30)).toBeLessThan(OUT_OF_TUNE_CENTS);
    }
});

test('a tuner shows nothing for noise', () => {
  expect(tunerPitch(guitar([], { noise: 0.03 }), RATE, SILENCE_RMS)).toBeNull();
});

test('a string is found however far out of tune it is', () => {
  expect(nearestString(37)).toEqual({ string: 6, cents: -300 });
  expect(nearestString(56.5)).toEqual({ string: 3, cents: 150 });
});
