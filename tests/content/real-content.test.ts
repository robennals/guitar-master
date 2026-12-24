import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { validateContent } from '@/content/validate';
import { topoOrder } from '@/tree/state';

test('all lessons and songs in content/ are valid', () => {
  expect(validateContent(loadContent())).toEqual([]);
});

test('every linked tab comes after the lessons that teach how to read it', () => {
  const c = loadContent();
  const missing = [...c.songs.values()].flatMap((song) =>
    song.arrangements.flatMap((a) => {
      const known = new Set(topoOrder(c, a.requires));
      return a.tabs.flatMap((t) => {
        // Ultimate Guitar chord sheets have "-chords-" in their URL.
        const needs = ['reading-tab', ...(/-chords-/.test(t.url) ? ['reading-a-chord-sheet'] : [])];
        return needs.filter((n) => !known.has(n)).map((n) => `${song.id}/${a.id} needs ${n} for ${t.url}`);
      });
    }),
  );
  expect(missing).toEqual([]);
});

test('no tune is played in more than three lessons', () => {
  const lessons = new Map<string, string[]>();
  for (const skill of loadContent().skills.values())
    for (const tune of new Set(skill.tunes.map((t) => t.replace(/ \(.*/, '')))) lessons.set(tune, [...(lessons.get(tune) ?? []), skill.id]);
  expect([...lessons].filter(([, ids]) => ids.length > 3)).toEqual([]);
});
