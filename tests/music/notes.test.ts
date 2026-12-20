import { describe, expect, test } from 'vitest';
import { notesOnFretboard, parseScaleName } from '@/music/notes';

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
  test('unknown scale throws', () => {
    expect(() => notesOnFretboard('lydian dominant flat 13', 'C', 0, 3)).toThrow(/Unknown scale/);
  });
});

test('parseScaleName splits root and scale', () => {
  expect(parseScaleName('A minor pentatonic')).toEqual({ root: 'A', scale: 'minor pentatonic' });
  expect(parseScaleName('F# major')).toEqual({ root: 'F#', scale: 'major' });
});
