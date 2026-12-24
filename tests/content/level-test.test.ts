import { expect, test } from 'vitest';
import { lookUpChord } from '@/chords/book';
import { loadLevelTests } from '@/content/level-test';
import { loadContent } from '@/content/load';
import { levelTestErrors } from '@/content/sequence';
import { percentRight } from '@/lesson/LevelTest';
import { makeQuestion } from '@/music/ear';
import { checkTex } from '@/music/tex';

const tests = loadLevelTests();
const content = loadContent();

test('every level has a test, which only asks for what it and earlier levels teach', () => {
  expect(tests).toHaveLength(content.levels.length);
  expect(levelTestErrors(content, tests)).toEqual([]);
});

test('every part of a test works, and can be passed', () => {
  for (const part of tests.flat()) {
    if (part.kind === 'tab') expect(checkTex(part.tex), part.title).toBeNull();
    if (part.kind === 'changes') for (const name of [part.from, part.to]) expect(lookUpChord(name), name).not.toBeNull();
    if (part.kind === 'ear') {
      expect(() => makeQuestion(part.quiz, part.options)).not.toThrow();
      expect(part.pass).toBeLessThanOrEqual(part.rounds);
    }
    if (part.kind === 'questions') {
      expect(part.pass).toBeLessThanOrEqual(part.questions.length);
      for (const q of part.questions) expect(new Set(q.answers).size, q.ask).toBe(q.answers.length);
    }
  }
});

test('a nearly right note counts for half', () => {
  expect(percentRight({ hit: 6, close: 2, miss: 2 })).toBe(70);
  expect(percentRight({ hit: 0, close: 0, miss: 0 })).toBe(0);
});
