import { describe, expect, test } from 'vitest';
import { checkTuning, noiseLevel, openStringNear, silenceFor, tunerReading } from '@/music/calibrate';
import { SILENCE_RMS } from '@/music/pitch';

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
