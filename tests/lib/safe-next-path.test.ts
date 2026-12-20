import { expect, test } from 'vitest';
import { safeNextPath } from '@/lib/safe-next-path';

test('keeps same-site paths', () => {
  expect(safeNextPath('/skills/open-chord-em')).toBe('/skills/open-chord-em');
});
test('rejects other sites and odd values', () => {
  expect(safeNextPath('https://evil.example')).toBe('/');
  expect(safeNextPath('//evil.example')).toBe('/');
  expect(safeNextPath('/\\evil.example')).toBe('/');
  expect(safeNextPath(null)).toBe('/');
});
test('rejects paths that browsers turn into another site', () => {
  // URL parsing strips tabs and newlines, so '/\t/evil' becomes '//evil'.
  expect(safeNextPath('/\t/evil.example')).toBe('/');
  expect(safeNextPath('/\n/evil.example')).toBe('/');
  expect(safeNextPath('/\r\n/evil.example/x')).toBe('/');
});
test('keeps the query and hash of a same-site path', () => {
  expect(safeNextPath('/skills?view=list#top')).toBe('/skills?view=list#top');
});
