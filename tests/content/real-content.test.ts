import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { validateContent } from '@/content/validate';

test('all lessons and songs in content/ are valid', () => {
  expect(validateContent(loadContent())).toEqual([]);
});

