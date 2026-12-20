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
