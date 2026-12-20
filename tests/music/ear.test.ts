import { describe, expect, test } from 'vitest';
import { makeQuestion, seededRng } from '@/music/ear';
import { checkTex } from '@/music/tex';

describe('makeQuestion', () => {
  for (const [kind, options] of [
    ['chord-quality', ['major', 'minor']],
    ['chord-quality', ['major', 'minor', 'dominant 7', 'major 7', 'minor 7']],
    ['interval', ['minor 3rd', 'major 3rd', 'perfect 5th', 'octave']],
    ['chord-change', ['I', 'IV', 'V', 'vi']],
  ] as const) {
    test(`${kind} with ${options.join('/')} gives playable tex and a valid answer`, () => {
      const rng = seededRng(42);
      for (let i = 0; i < 25; i++) {
        const q = makeQuestion(kind, [...options], rng);
        expect(options).toContain(q.answer);
        expect(checkTex(q.tex)).toBeNull();
      }
    });
  }

  test('unknown option throws', () => {
    expect(() => makeQuestion('interval', ['tritone-ish'], seededRng(1))).toThrow(/Unknown/);
  });

  test('every option eventually comes up', () => {
    const rng = seededRng(7);
    const seen = new Set(Array.from({ length: 60 }, () => makeQuestion('chord-quality', ['major', 'minor'], rng).answer));
    expect(seen).toEqual(new Set(['major', 'minor']));
  });
});
