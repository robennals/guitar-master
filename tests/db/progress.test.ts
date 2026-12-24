import { beforeEach, describe, expect, test } from 'vitest';
import * as schema from '@/db/schema';
import {
  getBestScore, getDoneSkills, getSongDone, getTargets, recordScore,
  setSkillDone, setSongPartDone, setTarget, importSnapshot, getSnapshot, applyChangeToDb,
} from '@/db/progress';
import { createTestDb, type TestDb } from '../helpers/test-db';

let db: TestDb;

beforeEach(async () => {
  db = await createTestDb();
  await db.insert(schema.user).values([
    { id: 'u1', name: '', email: 'u1@example.com' },
    { id: 'u2', name: '', email: 'u2@example.com' },
  ]);
});

describe('skills', () => {
  test('mark and unmark round-trip', async () => {
    await setSkillDone(db, 'u1', 'open-chord-em', true);
    expect(await getDoneSkills(db, 'u1')).toEqual(new Set(['open-chord-em']));
    await setSkillDone(db, 'u1', 'open-chord-em', false);
    expect(await getDoneSkills(db, 'u1')).toEqual(new Set());
  });
  test('marking twice is idempotent', async () => {
    await setSkillDone(db, 'u1', 'a', true);
    await setSkillDone(db, 'u1', 'a', true);
    expect(await getDoneSkills(db, 'u1')).toEqual(new Set(['a']));
  });
  test('several can be marked at once, whether or not they were done before', async () => {
    await setSkillDone(db, 'u1', 'a', true);
    await applyChangeToDb(db, 'u1', { kind: 'skills', ids: ['a', 'b'] });
    await applyChangeToDb(db, 'u1', { kind: 'skills', ids: [] });
    expect(await getDoneSkills(db, 'u1')).toEqual(new Set(['a', 'b']));
  });
  test("users don't see each other's progress", async () => {
    await setSkillDone(db, 'u1', 'a', true);
    expect(await getDoneSkills(db, 'u2')).toEqual(new Set());
  });
});

describe('songs', () => {
  test('song parts round-trip as songId:part keys', async () => {
    await setSongPartDone(db, 'u1', 'zombie', 'basic-strum', true);
    await setSongPartDone(db, 'u1', 'zombie', 'understand', true);
    expect(await getSongDone(db, 'u1')).toEqual(new Set(['zombie:basic-strum', 'zombie:understand']));
    await setSongPartDone(db, 'u1', 'zombie', 'understand', false);
    expect(await getSongDone(db, 'u1')).toEqual(new Set(['zombie:basic-strum']));
  });
  test('targets on and off', async () => {
    await setTarget(db, 'u1', 'creep', 'picked', true);
    await setTarget(db, 'u1', 'creep', 'picked', true);
    expect(await getTargets(db, 'u1')).toEqual([{ songId: 'creep', part: 'picked' }]);
    await setTarget(db, 'u1', 'creep', 'picked', false);
    expect(await getTargets(db, 'u1')).toEqual([]);
  });
});

describe('scores', () => {
  test('recordScore keeps the max', async () => {
    expect(await getBestScore(db, 'u1', 'changes:em-c')).toBeNull();
    expect(await recordScore(db, 'u1', 'changes:em-c', 10)).toBe(10);
    expect(await recordScore(db, 'u1', 'changes:em-c', 7)).toBe(10);
    expect(await recordScore(db, 'u1', 'changes:em-c', 12)).toBe(12);
    expect(await getBestScore(db, 'u1', 'changes:em-c')).toBe(12);
  });
});

describe('snapshots', () => {
  test('importSnapshot merges guest progress into an account', async () => {
    await setSkillDone(db, 'u1', 'a', true);
    await recordScore(db, 'u1', 'k', 9);
    await importSnapshot(db, 'u1', {
      skills: ['a', 'b'], songParts: ['zombie:basic'], targets: [{ songId: 'creep', part: 'picked' }], scores: { k: 5, j: 3 },
    });
    expect(await getSnapshot(db, 'u1')).toEqual({
      skills: ['a', 'b'], songParts: ['zombie:basic'], targets: [{ songId: 'creep', part: 'picked' }], scores: { k: 9, j: 3 },
    });
  });
  test('applyChangeToDb routes each kind of change', async () => {
    await applyChangeToDb(db, 'u1', { kind: 'skill', id: 'a', done: true });
    await applyChangeToDb(db, 'u1', { kind: 'songPart', songId: 's', part: 'basic', done: true });
    await applyChangeToDb(db, 'u1', { kind: 'target', songId: 's', part: 'basic', on: true });
    await applyChangeToDb(db, 'u1', { kind: 'score', key: 'k', score: 4 });
    expect(await getSnapshot(db, 'u1')).toEqual({
      skills: ['a'], songParts: ['s:basic'], targets: [{ songId: 's', part: 'basic' }], scores: { k: 4 },
    });
  });
});
