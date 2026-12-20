import { expect, test } from 'vitest';
import { saveErrorMessage, trySave } from '@/progress/save';

test('passes through the server result', async () => {
  expect(await trySave(async () => ({ ok: true }))).toEqual({ ok: true });
  expect(await trySave(async () => ({ ok: false, reason: 'signed-out' }))).toEqual({ ok: false, reason: 'signed-out' });
});

test('a save that never reaches the server is reported, not treated as saved', async () => {
  const result = await trySave(async () => { throw new TypeError('Failed to fetch'); });
  expect(result).toEqual({ ok: false, reason: 'unreachable' });
  expect(saveErrorMessage('unreachable')).toMatch(/couldn't reach/i);
});
