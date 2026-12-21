import { describe, expect, test } from 'vitest';
import { findCycle, missingPrerequisites, pathToTarget, skillStates, songPartProgress, songStates, topoOrder } from '@/tree/state';
import { makeContent } from '../helpers/content';

const c = makeContent({ a: [], b: ['a'], c: ['b'], d: ['a', 'b'] });

describe('skillStates', () => {
  test('root skill is available', () => {
    expect(skillStates(c, new Set()).get('a')).toBe('available');
  });
  test('skill with undone prereq is locked', () => {
    expect(skillStates(c, new Set()).get('b')).toBe('locked');
  });
  test('skill with all prereqs done is available', () => {
    expect(skillStates(c, new Set(['a', 'b'])).get('d')).toBe('available');
  });
  test('done skill with undone prerequisite stays done', () => {
    expect(skillStates(c, new Set(['c'])).get('c')).toBe('done');
  });
  test('skillStates ignores unknown done ids', () => {
    const states = skillStates(c, new Set(['gone', 'a']));
    expect(states.has('gone')).toBe(false);
    expect(states.get('b')).toBe('available');
  });
});

describe('findCycle', () => {
  test('finds a cycle', () => {
    expect(findCycle(new Map([['a', ['b']], ['b', ['a']]]))).toEqual(['a', 'b', 'a']);
  });
  test('returns null for a DAG', () => {
    expect(findCycle(new Map([['a', []], ['b', ['a']]]))).toBeNull();
  });
});

describe('topoOrder', () => {
  test('includes ancestors, prerequisites first', () => {
    expect(topoOrder(c, ['c'])).toEqual(['a', 'b', 'c']);
  });
});

describe('pathToTarget', () => {
  const withSong = makeContent({ a: [], b: ['a'], c: ['b'] }, [
    { id: 's', arrangements: [{ id: 'basic', title: 'B', requires: ['c'] }] },
  ]);
  test('lists not-done skills in order', () => {
    expect(pathToTarget(withSong, new Set(['a']), 's', { arrangement: 'basic' })).toEqual(['b', 'c']);
  });
  test('works for depths', () => {
    const s = makeContent({ a: [], b: ['a'] }, [
      { id: 's', depths: { understand: ['b'], improvise: [], write: [], byEar: [] } },
    ]);
    expect(pathToTarget(s, new Set(), 's', { depth: 'understand' })).toEqual(['a', 'b']);
  });
});

describe('songPartProgress', () => {
  test('counts done required skills', () => {
    expect(songPartProgress(new Set(['a', 'x']), ['a', 'b'])).toEqual({ done: 1, total: 2 });
  });
});

describe('songStates', () => {
  const songs = makeContent({}, [{ id: 's1' }, { id: 's2', unlocksAfter: ['s1'] }]);
  test('song is locked until earlier song first arrangement done', () => {
    expect(songStates(songs, new Set()).get('s2')).toBe('locked');
    expect(songStates(songs, new Set(['s1:basic'])).get('s2')).toBe('available');
    expect(songStates(songs, new Set(['s1:basic'])).get('s1')).toBe('done');
  });
});

describe('missingPrerequisites', () => {
  test('lists only the direct prerequisites not done yet', () => {
    expect(missingPrerequisites(c, new Set(['a']), 'd')).toEqual(['b']);
    expect(missingPrerequisites(c, new Set(), 'c')).toEqual(['b']);
  });
  test('is empty once every prerequisite is done, and for unknown skills', () => {
    expect(missingPrerequisites(c, new Set(['a', 'b']), 'd')).toEqual([]);
    expect(missingPrerequisites(c, new Set(), 'nope')).toEqual([]);
  });
});

