import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { LESSON_TAGS } from '@/lesson/cards';
import { SONG_TAB_NAMES, WIDGET_NAMES } from '@/widgets/names';

const content = loadContent();
const items = [...[...content.skills.values()].map((s) => ({ ...s, tags: LESSON_TAGS })), ...[...content.songs.values()].map((s) => ({ ...s, tags: s.publicDomain ? SONG_TAB_NAMES : [] }))].filter((i) => i.body);

test.each(items.map((i) => [i.filePath.split('/content/')[1], i] as const))('%s compiles and uses only known widgets', async (_, item) => {
  await expect(compile(item.body, { remarkPlugins: [remarkGfm] })).resolves.toBeTruthy();
  const used = [...item.body.matchAll(/<([A-Z][A-Za-z]*)/g)].map((m) => m[1]);
  expect(used.filter((name) => !([...WIDGET_NAMES, ...item.tags] as string[]).includes(name))).toEqual([]);
});

test('unknown widget names are caught', () => {
  expect((WIDGET_NAMES as readonly string[]).includes('Tabplayer')).toBe(false);
});
