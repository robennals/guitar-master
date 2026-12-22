import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { validateContent } from '@/content/validate';
import { learningOrder, topoOrder } from '@/tree/state';

test('all lessons and songs in content/ are valid', () => {
  expect(validateContent(loadContent())).toEqual([]);
});


test('the skill list order never puts a skill before one it needs', () => {
  const c = loadContent();
  const order = learningOrder(c, [...c.skills.values()]);
  expect(order).toHaveLength(c.skills.size);
  const position = new Map(order.map((id, i) => [id, i]));
  const misplaced = [...c.skills.values()].flatMap((s) =>
    s.requires.filter((r) => position.get(r)! > position.get(s.id)!).map((r) => `${s.id} before ${r}`),
  );
  expect(misplaced).toEqual([]);
});

test('strum pattern diagrams only appear once the lesson that explains them has been done', () => {
  const c = loadContent();
  const tooEarly = [...c.skills.values()]
    .filter((s) => s.body.includes('<StrumPattern') && !topoOrder(c, [s.id]).includes('strumming-quarter-notes'))
    .map((s) => s.id);
  expect(tooEarly).toEqual([]);
});

test('every linked tab comes after the lessons that teach how to read it', () => {
  const c = loadContent();
  const missing = [...c.songs.values()].flatMap((song) =>
    song.arrangements.flatMap((a) => {
      const known = new Set(topoOrder(c, a.requires));
      return a.tabs.flatMap((t) => {
        // Ultimate Guitar chord sheets have "-chords-" in their URL.
        const needs = ['reading-tab', ...(/-chords-/.test(t.url) ? ['reading-a-chord-sheet'] : [])];
        return needs.filter((n) => !known.has(n)).map((n) => `${song.id}/${a.id} needs ${n} for ${t.url}`);
      });
    }),
  );
  expect(missing).toEqual([]);
});
