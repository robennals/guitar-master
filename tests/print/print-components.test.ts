import { expect, test } from 'vitest';
import { printComponents } from '@/print/print-components';
import { mdxComponents } from '@/widgets/mdx-components';
import { WIDGET_NAMES } from '@/widgets/names';

test('lessons can write their own practice sheet', () => {
  expect(WIDGET_NAMES).toContain('PracticeSheet');
});

test('the print layout has a version of every widget a lesson can use', () => {
  expect(Object.keys(printComponents).sort()).toEqual([...WIDGET_NAMES].sort());
  expect(Object.keys(mdxComponents).sort()).toEqual([...WIDGET_NAMES].sort());
});

test('interactive-only widgets are replaced on paper', () => {
  for (const name of ['TabPlayer', 'EarQuiz', 'ChangeTimer', 'YouTube'] as const) {
    expect(printComponents[name]).not.toBe(mdxComponents[name]);
  }
});

test('a listen-only exercise is described for the app box like any other player', async () => {
  const { appOnlyItems } = await import('@/print/lesson-parts');
  expect(appOnlyItems('<TabPlayer title="Mystery A" listenOnly tex="0.6.4" />')).toEqual([{ kind: 'listen', label: 'Mystery A' }]);
});
