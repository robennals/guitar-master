import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { Beats, Picture, type PictureName } from '@/widgets/Pictures';

describe('Beats', () => {
  const draw = (pattern: string, beats?: number) => renderToStaticMarkup(<Beats label="Notes" pattern={pattern} beats={beats} />);

  test('draws a block per note, as wide as it lasts', () => {
    const widths = [...draw('1 1 2').matchAll(/<rect[^>]* width="(\d+)"/g)].map((m) => Number(m[1]));
    expect(widths).toEqual([115, 115, 235]);
  });

  test('marks silent beats, and counts "and" only when something starts there', () => {
    expect(draw('1 r1 2')).toContain('stroke-dasharray');
    expect(draw('1 1 2')).not.toContain('&amp;');
    expect(draw('0.5 0.5 1 2')).toContain('&amp;');
  });

  test('counts over from 1 in the next bar', () => {
    expect([...draw('3 1 1 1', 3).matchAll(/>(\d)<\/text>/g)].map((m) => m[1])).toEqual(['1', '2', '3', '1', '2', '3']);
  });

  test('rejects what it cannot read, and bars that do not add up', () => {
    expect(() => draw('1 x 2')).toThrow('must be a length');
    expect(() => draw('1 1 1')).toThrow("isn't whole bars of 4");
  });
});

test('every picture has a description, and an unknown one is an error', () => {
  const names: PictureName[] = ['guitar-parts', 'finger-numbers', 'behind-the-fret', 'chord-chart', 'strum-direction', 'tab-lines'];
  for (const name of names) expect(renderToStaticMarkup(<Picture name={name} />)).toMatch(/aria-label="[^"]{20,}"/);
  expect(() => renderToStaticMarkup(<Picture name={'nope' as PictureName} />)).toThrow('no picture called "nope"');
});
