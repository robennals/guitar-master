import { describe, expect, test } from 'vitest';
import { applyChange, applyLocalChange, emptySnapshot, loadLocal, mergeSnapshots, saveLocal, LOCAL_KEY } from '@/progress/snapshot';

class MemoryStorage {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe('applyChange', () => {
  test('marks and unmarks a skill', () => {
    const s1 = applyChange(emptySnapshot(), { kind: 'skill', id: 'a', done: true });
    expect(s1.skills).toEqual(['a']);
    expect(applyChange(s1, { kind: 'skill', id: 'a', done: true }).skills).toEqual(['a']);
    expect(applyChange(s1, { kind: 'skill', id: 'a', done: false }).skills).toEqual([]);
  });
  test('passing a level test marks its skills done, once each', () => {
    const s = applyChange({ ...emptySnapshot(), skills: ['a'] }, { kind: 'skills', ids: ['a', 'b'] });
    expect(s.skills).toEqual(['a', 'b']);
  });
  test('song parts and targets', () => {
    let s = applyChange(emptySnapshot(), { kind: 'songPart', songId: 'zombie', part: 'basic', done: true });
    s = applyChange(s, { kind: 'target', songId: 'creep', part: 'picked', on: true });
    expect(s.songParts).toEqual(['zombie:basic']);
    expect(s.targets).toEqual([{ songId: 'creep', part: 'picked' }]);
    s = applyChange(s, { kind: 'target', songId: 'creep', part: 'picked', on: false });
    expect(s.targets).toEqual([]);
  });
  test('scores only go up', () => {
    let s = applyChange(emptySnapshot(), { kind: 'score', key: 'k', score: 10 });
    s = applyChange(s, { kind: 'score', key: 'k', score: 7 });
    expect(s.scores).toEqual({ k: 10 });
  });
});

describe('local storage', () => {
  test('round-trips a snapshot', () => {
    const storage = new MemoryStorage();
    const s = applyChange(emptySnapshot(), { kind: 'skill', id: 'a', done: true });
    saveLocal(storage, s);
    expect(loadLocal(storage)).toEqual(s);
  });
  test('corrupt data loads as empty', () => {
    const storage = new MemoryStorage();
    storage.setItem(LOCAL_KEY, '{not json');
    expect(loadLocal(storage)).toEqual(emptySnapshot());
    storage.setItem(LOCAL_KEY, JSON.stringify({ skills: 'nope' }));
    expect(loadLocal(storage)).toEqual(emptySnapshot());
  });
});

test('mergeSnapshots unions everything and keeps best scores', () => {
  const a = { skills: ['a'], songParts: ['s:x'], targets: [{ songId: 's', part: 'x' }], scores: { k: 5, j: 1 } };
  const b = { skills: ['a', 'b'], songParts: [], targets: [{ songId: 's', part: 'x' }], scores: { k: 9 } };
  expect(mergeSnapshots(a, b)).toEqual({
    skills: ['a', 'b'], songParts: ['s:x'], targets: [{ songId: 's', part: 'x' }], scores: { k: 9, j: 1 },
  });
});

describe('applyLocalChange', () => {
  test('a change in one tab keeps changes another tab already saved', () => {
    const storage = new MemoryStorage();
    // Both tabs loaded with no progress; tab A then marks a song part.
    applyLocalChange(storage, { kind: 'songPart', songId: 'zombie', part: 'basic', done: true });
    // Tab B, still holding the old empty snapshot, marks a skill.
    const after = applyLocalChange(storage, { kind: 'skill', id: 'a', done: true });
    expect(after.songParts).toEqual(['zombie:basic']);
    expect(loadLocal(storage)).toEqual(after);
  });
});
