import { expect, test } from 'vitest';
import { wordSize } from '@/widgets/SongWords';

test('words shrink to keep the closest pair apart, but stay big enough to read', () => {
  const words = [{ tick: 0, text: 'laugh-' }, { tick: 480, text: 'ing' }, { tick: 1440, text: 'all' }];
  expect(wordSize(words, 0.2)).toBe(15);
  const tight = wordSize(words, 0.07);
  expect(tight).toBeGreaterThan(9);
  expect(tight).toBeLessThan(15);
  expect(wordSize(words, 0.01)).toBe(9);
});
