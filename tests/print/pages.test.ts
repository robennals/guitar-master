import { expect, test } from 'vitest';
import { readLesson } from '@/lesson/cards';
import { sheetZoom } from '@/print/PrintSheet';
import { printPages } from '@/print/pages';

const card = (kind: string, title: string) => `<${kind} title="${title}">\n\nWords.\n\n</${kind}>`;

test('each exercise gets a page, topped by the explanations before it, and the checklist comes last', () => {
  const lesson = readLesson([card('Explain', 'A'), card('Explain', 'B'), card('Exercise', 'One'), card('Exercise', 'Two'), card('Explain', 'C'), '<Done>\n\n- Do it\n\n</Done>'].join('\n\n'));
  expect(printPages(lesson).map((p) => [p.explanations.map((e) => e.title), p.exercise?.title])).toEqual([
    [['A', 'B'], 'One'],
    [[], 'Two'],
    [['C'], undefined],
  ]);
});

test('a page too tall for a sheet shrinks to fit, and one that fits is left alone', () => {
  expect(sheetZoom(300)).toBe(1);
  expect(sheetZoom(1420)).toBe(0.5);
});
