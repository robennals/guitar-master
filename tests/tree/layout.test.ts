import { expect, test } from 'vitest';
import { layoutTree } from '@/tree/layout';
import { validateContent } from '@/content/validate';
import { makeContent } from '../helpers/content';

const nodes = [
  { id: 'a', requires: [], level: 0, area: 'foundations' },
  { id: 'b', requires: ['a'], level: 0, area: 'chords' },
  { id: 'c', requires: ['b', 'a'], level: 1, area: 'chords' },
  { id: 'd', requires: ['c'], level: 1, area: 'chords' },
  { id: 'e', requires: ['missing'], level: 1, area: 'chords' },
] as const;

test('places every node, prerequisites above the skills that need them', () => {
  const { positions } = layoutTree([...nodes].map((n) => ({ ...n, requires: [...n.requires] })));
  expect([...positions.keys()].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  expect(positions.get('a')!.y).toBeLessThan(positions.get('b')!.y);
  expect(positions.get('b')!.y).toBeLessThan(positions.get('c')!.y);
  expect(positions.get('c')!.y).toBeLessThan(positions.get('d')!.y);
});

test('each area gets its own column', () => {
  const { positions, columns } = layoutTree([...nodes].map((n) => ({ ...n, requires: [...n.requires] })));
  expect(columns.map((c) => c.area)).toEqual(['foundations', 'chords']);
  expect(positions.get('a')!.x).toBeLessThan(positions.get('b')!.x);
  // Same area, same depth within a level → side by side in the column.
  expect(positions.get('c')!.y).toBe(positions.get('e')!.y);
  expect(positions.get('c')!.x).not.toBe(positions.get('e')!.x);
});

test('validateContent rejects a skill that requires a later-level skill', () => {
  const c = makeContent({ a: ['b'], b: [] }, [], { a: { level: 0 }, b: { level: 1 } });
  expect(validateContent(c).join('\n')).toMatch(/later level/);
});
