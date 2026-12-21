import { describe, expect, test } from 'vitest';
import { validateContent } from '@/content/validate';
import { checkTex } from '@/music/tex';
import { makeContent } from '../helpers/content';

describe('validateContent', () => {
  test('valid content has no errors', () => {
    expect(validateContent(makeContent({ a: [], b: ['a'] }))).toEqual([]);
  });

  test('rejects a skill that requires a later-level skill', () => {
    const c = makeContent({ a: ['b'], b: [] }, [], { a: { level: 0 }, b: { level: 1 } });
    expect(validateContent(c).join('\n')).toMatch(/later level/);
  });

  test('reports missing prerequisite id', () => {
    const errors = validateContent(makeContent({ a: ['nope'] }));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/a.*nope/);
  });

  test('reports missing ids in songs', () => {
    const c = makeContent({ a: [] }, [
      {
        id: 's',
        unlocksAfter: ['other-song'],
        arrangements: [{ id: 'basic', title: 'B', requires: ['missing-skill'], tabs: [] }],
        depths: { understand: ['missing-depth-skill'], improvise: [], write: [], byEar: [] },
      },
    ]);
    const errors = validateContent(c).join('\n');
    expect(errors).toMatch(/other-song/);
    expect(errors).toMatch(/missing-skill/);
    expect(errors).toMatch(/missing-depth-skill/);
  });

  test('reports cycle', () => {
    expect(validateContent(makeContent({ a: ['b'], b: ['a'] })).join('\n')).toMatch(/cycle/i);
  });

  test('reports outline skill with body', () => {
    const c = makeContent({ a: [] }, [], { a: { outline: true, body: 'oops' } });
    expect(validateContent(c).join('\n')).toMatch(/outline/i);
  });

  test('reports written skill without body', () => {
    const c = makeContent({ a: [] }, [], { a: { body: '' } });
    expect(validateContent(c).join('\n')).toMatch(/no lesson/i);
  });

  test('validateContent reports alphaTex parse errors', () => {
    const c = makeContent({ a: [] }, [], { a: { body: 'Try this:\n\n<TabPlayer tex="this is not tex {{" />' } });
    const errors = validateContent(c);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/a\.mdx/);
  });

  test('checks template-literal and fenced alphatex', () => {
    const body = [
      '<TabPlayer tex={`',
      '\\\\tempo 80 .',
      '0.6.4 2.5.4 |',
      '`} />',
      '',
      '```alphatex',
      '(0.6 2.5 {{',
      '```',
    ].join('\n');
    const errors = validateContent(makeContent({ a: [] }, [], { a: { body } }));
    expect(errors).toHaveLength(1);
  });
});

test('rejects single backslashes inside template-literal tex', () => {
  const body = '<TabPlayer tex={`\\tempo 80 . 0.6.4 |`} />';
  const errors = validateContent(makeContent({ a: [] }, [], { a: { body } }));
  expect(errors.join('\n')).toMatch(/backslash/i);
});

describe('checkTex', () => {
  test('returns null for valid tex', () => {
    expect(checkTex('\\tempo 80 . 0.6.4 2.5.4 2.4.4 0.6.4 |')).toBeNull();
  });
  test('returns a message for invalid tex', () => {
    expect(checkTex('not tex {{')).toMatch(/not closed/i);
  });
  test('rejects note effects written after the duration, which alphaTab rejects or reads as beat effects', () => {
    expect(checkTex('\\tempo 80 . 5.3.2{v} r.2 |')).toMatch(/before the duration/);
    expect(checkTex('\\tempo 80 . (0.6 2.5).4{bd pm} r.4 r.2 |')).toMatch(/before the duration/);
  });
  test('accepts note effects before the duration and strums after it', () => {
    expect(checkTex('\\tempo 80 . 5.3{v}.2 7.3{b (0 4)}.4 (0.6{pm} 2.5{pm}).8{bd} r.8 |')).toBeNull();
  });
  test('accepts text labels after the duration, even when a word in them looks like a note effect', () => {
    expect(checkTex("\\tempo 80 . 0.4.8{txt 'Hold D, then b string'} 3.2.8 2.1.4 r.2 |")).toBeNull();
  });
});
