import { expect, test } from 'vitest';
import { handProblem, handText, obviousHand, pickedFrets } from '@/music/hand';

test('says how the hand plays a tab in plain words', () => {
  expect(handText('chord')).toBe('Picking around a chord you hold');
  expect(handText('fret 5')).toBe('One finger per fret, index finger at fret 5');
  expect(handText('frets 7, 5, 2')).toBe('One finger per fret, index finger at fret 7, then 5, then 2');
  expect(handText('chord, then fret 1')).toBe('A chord you hold, then: one finger per fret, index finger at fret 1');
  expect(handText('sideways')).toBeNull();
});

test('finds the picked notes, not strums, tunings or labels', () => {
  expect(pickedFrets("\\tempo 80 \\tuning (E4 B3 G3 D3 A2 D2) . 3.6.4{txt '7.5.4'} (0.6 2.5).4{bd} 12.1{lr}.8")).toEqual([3, 12]);
});

test('open strings and strums need no explaining', () => {
  expect(obviousHand('. 0.6.4 0.5.4')).toBe('open');
  expect(obviousHand('. (0.6 2.5 2.4).4{bd}')).toBe('strum');
  expect(obviousHand('. (2.4 2.3).4')).toBeNull();
  expect(obviousHand('. 2.4.4')).toBeNull();
});

test('a position has to reach the notes, give or take a stretch', () => {
  expect(handProblem('. 5.6.4 8.6.4 9.6.4', 'fret 5')).toBeNull();
  expect(handProblem('. 5.6.4 10.6.4', 'fret 5')).toContain('fret 10 is out of reach');
  expect(handProblem('. 5.6.4 10.6.4', 'frets 5, 8')).toBeNull();
  expect(handProblem('. 5.6.4', undefined)).toContain('needs hand');
  expect(handProblem('. 5.6.4', 'wrong')).toContain("isn't one of the ways");
});
