import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { PrintEarQuiz } from '@/print/AppOnlyNote';
import { printReadiness } from '@/print/PrintToolbar';

test('the note left on paper points to the app box at the top', () => {
  const html = renderToStaticMarkup(<PrintEarQuiz kind="chord-quality" options={['major', 'minor']} scoreKey="x" />);
  expect(html).toContain('In the app: Ear quiz');
  expect(html).toContain('box at the top');
  expect(html).not.toContain('at the end');
});

test('printing waits for the tab, but not forever', () => {
  expect(printReadiness(-1, 0)).toBe('drawing');
  expect(printReadiness(2, 1000)).toBe('drawing');
  expect(printReadiness(0, 1000)).toBe('ready');
  expect(printReadiness(1, 15_000)).toBe('gave-up');
});
