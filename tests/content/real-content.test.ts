import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { validateContent } from '@/content/validate';
import { learningOrder } from '@/tree/state';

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
