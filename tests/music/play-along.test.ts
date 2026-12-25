import { expect, test } from 'vitest';
import { parseChordSpec } from '@/music/chords';
import { parseSteps, stepsToAlphaTex } from '@/music/play-along';
import { checkTex } from '@/music/tex';

const EM = parseChordSpec('022000', '023000');

test('reads which strings to strike on each beat, 6 the thickest', () => {
  expect(parseSteps('6 321 -')).toEqual([[0], [3, 4, 5], []]);
  expect(() => parseSteps('6 7')).toThrow('must be string numbers');
});

test('plays them on the chord, a beat each', () => {
  const tex = stepsToAlphaTex(parseSteps('5 321 -'), EM, 90);
  expect(tex).toContain('\\ts 3 4 2.5.4 (0.3 0.2 0.1).4{bd} r.4 |');
  expect(checkTex(tex)).toBeNull();
});

test("won't strike a string the chord leaves out", () => {
  expect(() => stepsToAlphaTex(parseSteps('6'), parseChordSpec('xx0232'), 90)).toThrow('which the chord leaves out');
});
