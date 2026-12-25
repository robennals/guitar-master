import { describe, expect, test } from 'vitest';
import { lookUpChord } from '@/chords/book';
import { pitchClasses } from '@/chords/theory';
import { ChangeCounter, StrumCounter } from '@/music/chord-changes';
import { parseChordSpec } from '@/music/chords';
import { hear, rms } from '@/music/pitch';
import { guitar, RATE } from '../helpers/guitar-audio';

const EM = [40, 47, 52, 55, 59, 64];
const E = [40, 47, 52, 56, 59, 64];
const E_WITHOUT_G_SHARP = [40, 47, 52, 59, 64];
const C = [48, 52, 55, 60, 64];

const notesOf = (name: string) => pitchClasses(lookUpChord(name)!.chord);

/** Plays each chord for a few moments, and returns the count. */
function countChanges(from: string, to: string, played: number[][], moments = 4): number {
  const counter = new ChangeCounter([notesOf(from), notesOf(to)]);
  for (const midis of played) {
    const heard = hear(guitar(midis), RATE);
    for (let i = 0; i < moments; i++) counter.hear(heard);
  }
  return counter.count;
}

test('counts each change, but not the first chord', () => {
  expect(countChanges('Em', 'C', [EM, C, EM, C])).toBe(3);
});

test('tells apart chords that differ by one note', () => {
  expect(countChanges('Em', 'E', [EM, E, EM])).toBe(2);
});

test('strumming the same chord again is not a change', () => {
  expect(countChanges('Em', 'C', [EM, EM, C, C])).toBe(1);
});

test('a chord with a note missing does not count', () => {
  expect(countChanges('Em', 'E', [EM, E_WITHOUT_G_SHARP, EM])).toBe(0);
});

test('a chord heard only for an instant does not count', () => {
  expect(countChanges('Em', 'C', [EM, C], 2)).toBe(0);
});

test('silence between chords is fine', () => {
  expect(countChanges('Em', 'C', [EM, [], C])).toBe(1);
});

describe('StrumCounter', () => {
  const EM_WITHOUT_G = [40, 47, 52, 59, 64];

  /** Plays each strum for long enough to judge, dying away, and returns what was missing from each one counted. */
  function strums(frets: string, played: number[][]): number[][] {
    const counter = new StrumCounter(parseChordSpec(frets));
    return played.flatMap((midis) => {
      const audio = guitar(midis);
      const heard = hear(audio, RATE);
      return Array.from({ length: 30 }, (_, i) => counter.hear(heard, rms(audio) * 0.97 ** i)).flatMap((strum) => (strum ? [strum.missing] : []));
    });
  }

  test('counts each strum once, however long it rings', () => {
    expect(strums('022000', [EM, EM, EM])).toEqual([[], [], []]);
  });

  test('names the string that did not ring', () => {
    expect(strums('022000', [EM, EM_WITHOUT_G, EM])).toEqual([[], [3], []]);
  });

  test('names every string that plays the missing note', () => {
    expect(strums('x32010', [[48, 55, 60]])).toEqual([[2, 5]]);
  });

  test('names a string that should have been left out', () => {
    const D = [50, 57, 62, 66];
    const counter = () => new StrumCounter(parseChordSpec('xx0232'));
    const stray = (midis: number[]) => {
      const [c, audio] = [counter(), guitar(midis)];
      const heard = hear(audio, RATE);
      return Array.from({ length: 30 }, () => c.hear(heard, rms(audio))).find((strum) => strum)?.stray;
    };
    expect(stray(D)).toEqual([]);
    expect(stray([40, ...D])).toEqual([0]);
    // The open A is one of D's own notes, so it does no harm.
    expect(stray([45, ...D])).toEqual([]);
  });

  test('silence is not a strum', () => {
    expect(strums('022000', [[], EM, [], []])).toEqual([[]]);
  });

  test('leaves out notes too high to listen for', () => {
    // The B (71) is only on the high E string.
    expect(strums('x-x-x-0-1-7', [[55, 60]])).toEqual([[]]);
  });
});
