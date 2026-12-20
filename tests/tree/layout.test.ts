import { expect, test } from 'vitest';
import { layoutTree } from '@/tree/layout';

test('places every node, prerequisites above the skills that need them', () => {
  const pos = layoutTree([
    { id: 'a', requires: [] },
    { id: 'b', requires: ['a'] },
    { id: 'c', requires: ['b', 'a'] },
    { id: 'd', requires: ['missing'] },
  ]);
  expect([...pos.keys()].sort()).toEqual(['a', 'b', 'c', 'd']);
  expect(pos.get('a')!.y).toBeLessThan(pos.get('b')!.y);
  expect(pos.get('b')!.y).toBeLessThan(pos.get('c')!.y);
});
