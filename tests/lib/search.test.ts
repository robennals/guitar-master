import { expect, test } from 'vitest';
import { matchesSearch } from '@/lib/search';

test('an empty or blank query matches everything', () => {
  expect(matchesSearch('', ['Wonderwall'])).toBe(true);
  expect(matchesSearch('   ', ['Wonderwall'])).toBe(true);
});
test('matches part of a word, ignoring case', () => {
  expect(matchesSearch('WONDER', ['Wonderwall', 'Oasis'])).toBe(true);
  expect(matchesSearch('xyz', ['Wonderwall', 'Oasis'])).toBe(false);
});
test('every word must appear, but they can be in different fields', () => {
  expect(matchesSearch('oasis wonder', ['Wonderwall', 'Oasis'])).toBe(true);
  expect(matchesSearch('oasis beatles', ['Wonderwall', 'Oasis'])).toBe(false);
});
test('a word cannot match across the gap between two fields', () => {
  expect(matchesSearch('wallo', ['Wonderwall', 'Oasis'])).toBe(false);
});
test('ignores accents', () => {
  expect(matchesSearch('beyonce', ['Halo', 'Beyoncé'])).toBe(true);
  expect(matchesSearch('café', ['Cafe song'])).toBe(true);
});

test('straight and curly apostrophes match each other', () => {
  expect(matchesSearch("i'm yours", ['I’m Yours'])).toBe(true);
  expect(matchesSearch('i’m yours', ["I'm Yours"])).toBe(true);
});
