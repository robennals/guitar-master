import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { PrintChangeTimer, PrintCleanStrums, PrintEarQuiz, PrintYouTube } from '@/print/AppOnlyNote';
import { PaperTab } from '@/print/print-components';
import { printReadiness } from '@/print/PrintToolbar';

test('what only works in the app leaves a note saying what it is', () => {
  expect(renderToStaticMarkup(<PrintEarQuiz kind="chord-quality" options={['major', 'minor']} scoreKey="x" />)).toContain('In the app: ear quiz (major, minor).');
  expect(renderToStaticMarkup(<PrintChangeTimer from="Em" to="C" scoreKey="x" />)).toContain('In the app: time your changes, Em ↔ C.');
  expect(renderToStaticMarkup(<PrintYouTube id="x" title="Strumming" />)).toContain('In the app: video, Strumming.');
});

test('tab that would give away a listening exercise is not printed', () => {
  const html = renderToStaticMarkup(<PaperTab listenOnly title="Mystery A" tex="0.6.4" />);
  expect(html).toContain('In the app: listen to Mystery A.');
  expect(html).not.toContain('data-print-tab');
  expect(renderToStaticMarkup(<PaperTab title="Example" tex="0.6.4" />)).toContain('data-print-tab');
});

test('counted strums become boxes to tick', () => {
  const html = renderToStaticMarkup(<PrintCleanStrums name="Em" frets="022000" count={4} />);
  expect(html).toContain('Em chord diagram');
  expect(html.match(/size-7/g)).toHaveLength(4);
});

test('printing waits for the tab, but not forever', () => {
  expect(printReadiness(-1, 0)).toBe('drawing');
  expect(printReadiness(2, 1000)).toBe('drawing');
  expect(printReadiness(0, 1000)).toBe('ready');
  expect(printReadiness(1, 15_000)).toBe('gave-up');
});
