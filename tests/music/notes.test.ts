import { describe, expect, test } from 'vitest';
import { notesFromSpec, notesOnFretboard, parseScaleName } from '@/music/notes';

describe('notesOnFretboard', () => {
  test('A minor pentatonic box 1', () => {
    const notes = notesOnFretboard('minor pentatonic', 'A', 5, 8);
    expect(notes).toContainEqual({ string: 6, fret: 5, interval: '1', name: 'A' });
    expect(notes).toContainEqual({ string: 6, fret: 8, interval: 'b3', name: 'C' });
    expect(notes).toHaveLength(12);
  });
  test('C major in open position includes open strings', () => {
    const notes = notesOnFretboard('major', 'C', 0, 3);
    expect(notes).toContainEqual({ string: 5, fret: 3, interval: '1', name: 'C' });
    expect(notes).toContainEqual({ string: 1, fret: 0, interval: '3', name: 'E' });
  });
  test('A Dorian and A Mixolydian differ only in their 3rd (C vs C#)', () => {
    const dorian = notesOnFretboard('dorian', 'A', 4, 8);
    const mixolydian = notesOnFretboard('mixolydian', 'A', 4, 8);
    expect(dorian).toContainEqual({ string: 4, fret: 4, interval: '6', name: 'F#' });
    expect(dorian).toContainEqual({ string: 3, fret: 5, interval: 'b3', name: 'C' });
    expect(mixolydian).toContainEqual({ string: 3, fret: 6, interval: '3', name: 'C#' });
    expect(mixolydian).toContainEqual({ string: 2, fret: 8, interval: 'b7', name: 'G' });
    expect(dorian).toHaveLength(17);
    expect(mixolydian).toHaveLength(16);
  });
  test('unknown scale throws', () => {
    expect(() => notesOnFretboard('lydian dominant flat 13', 'C', 0, 3)).toThrow(/Unknown scale/);
  });
});

test('parseScaleName splits root and scale', () => {
  expect(parseScaleName('A minor pentatonic')).toEqual({ root: 'A', scale: 'minor pentatonic' });
  expect(parseScaleName('F# major')).toEqual({ root: 'F#', scale: 'major' });
});

test('notes given as string:fret pairs are named', () => {
  expect(notesFromSpec('6:3,5:0,3:1')).toEqual([
    { string: 6, fret: 3, interval: '', name: 'G' },
    { string: 5, fret: 0, interval: '', name: 'A' },
    { string: 3, fret: 1, interval: '', name: 'G#' },
  ]);
});
