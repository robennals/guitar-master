import { describe, expect, test } from 'vitest';
import { fullTabTex, practiceTab } from '@/content/full-tab';
import { fullTabWords, practiceTabWords } from '@/content/song-words';
import type { FullTab, SongMeta } from '@/content/types';
import { validateContent } from '@/content/validate';
import { checkTex } from '@/music/tex';
import { LESSON, makeContent } from '../helpers/content';

describe('validateContent', () => {
  test('valid content has no errors', () => {
    expect(validateContent(makeContent({ a: [], b: ['a'] }))).toEqual([]);
  });

  test('rejects a skill that comes before one it requires', () => {
    expect(validateContent(makeContent({ a: ['b'], b: [] })).join('\n')).toMatch(/"a" comes before "b"/);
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
    const c = makeContent({ a: [] }, [], { a: { body: `<Exercise title="Bad">\n\nTry this:\n\n<TabPlayer tex="this is not tex {{" />\n\n</Exercise>\n\n${LESSON}` } });
    const errors = validateContent(c);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/a\.mdx/);
  });

  test('checks template-literal and fenced alphatex', () => {
    const body = [
      '<Exercise title="Bad">\n\nTry this:\n',
      '<TabPlayer tex={`',
      '\\\\tempo 80 .',
      '0.6.4 2.5.4 |',
      '`} />',
      '\n</Exercise>\n\n<Exercise title="Fenced">\n\nTry this too:\n',
      '```alphatex',
      '(0.6 2.5 {{',
      '```',
      `\n</Exercise>\n\n${LESSON}`,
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

test('reports lessons that are not made of cards, or have too much on one', () => {
  const errorsFor = (body: string) => validateContent(makeContent({ a: [] }, [], { a: { body } })).join('\n');
  expect(errorsFor('Just words.')).toMatch(/goes inside <Explain>.*a\.mdx/);
  expect(errorsFor(`<Explain title="Long">\n\n${'word '.repeat(61)}\n\n</Explain>\n\n${LESSON}`)).toMatch(/"Long" has 61 words; the most is 60 \(a\.mdx\)/);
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

describe('full tabs', () => {
  const fullTab = {
    setup: '\\tempo 90 \\ts 3 4',
    hand: 'fret 1',
    parts: [{ id: 'verse', title: 'Verse', tex: '0.1.2{d} | 1.1.2{d} |' }, { id: 'chorus', title: 'Chorus', hand: 'fret 3', tex: '3.1.2{d} |' }],
  };
  const page = '<FullTab arrangement="tune" />';
  const publicDomain = { collection: 'carols' as const, origin: 'Printed in 1700' };
  const song = (tab: Partial<FullTab> = {}, extra: Partial<SongMeta> = {}) =>
    makeContent({}, [{ id: 's', body: page, publicDomain, arrangements: [{ id: 'tune', title: 'T', requires: [], tabs: [], fullTab: { ...fullTab, ...tab } }], ...extra }]);

  test('the whole song names each part, and a part or a few bars can be cut from it', () => {
    const s = song().songs.get('s')!;
    expect(fullTabTex(fullTab)).toBe('\\tempo 90 \\ts 3 4 . \\section "Verse" 0.1.2{d} | 1.1.2{d} | \\section "Chorus" 3.1.2{d} |');
    expect(practiceTab(s, { arrangement: 'tune', part: 'verse', bars: '2' })).toEqual({ tex: '\\tempo 90 \\ts 3 4 . 1.1.2{d} |', hand: 'fret 1' });
    expect(practiceTab(s, { arrangement: 'tune', part: 'chorus' }).hand).toBe('fret 3');
    expect(validateContent(song())).toEqual([]);
  });

  test('only songs nobody owns can have one, and they must', () => {
    expect(validateContent(song({}, { publicDomain: undefined }))).toEqual([expect.stringContaining('only a song with publicDomain')]);
    const without = song({}, { body: 'x', arrangements: [{ id: 'tune', title: 'T', requires: [], tabs: [] }] });
    expect(validateContent(without)).toEqual([expect.stringContaining('needs a fullTab')]);
  });

  test('the page has to show it, and can only practise bars it has', () => {
    expect(validateContent(song({}, { body: 'x' }))).toEqual([expect.stringContaining('never shows')]);
    const practising = (props: string) => validateContent(song({}, { body: `${page}\n\n<PracticeTab title="t" ${props} />` }));
    expect(practising('arrangement="tune" part="verse" bars="1-2"')).toEqual([]);
    expect(practising('arrangement="tune" part="verse" bars="2-3"')).toEqual([expect.stringContaining('Bars "2-3"')]);
    expect(practising('arrangement="tune" part="verse" bars="last"')).toEqual([expect.stringContaining('Bars "last"')]);
    expect(practising('arrangement="tune" part="solo"')).toEqual([expect.stringContaining('no part "solo"')]);
    expect(practising('arrangement="strum" part="verse"')).toEqual([expect.stringContaining('no arrangement "strum"')]);
  });

  test('every bar has to add up, and settings belong in setup', () => {
    const verse = (tex: string) => validateContent(song({ parts: [{ id: 'verse', title: 'Verse', tex }] }));
    expect(verse('0.1.2{d} | 1.1.2 |')).toEqual([expect.stringContaining('bar 2 lasts 2 quarter notes, not 3')]);
    expect(verse('0.1.2{d} | \\ts 2 4 1.1.2 |')).toEqual([expect.stringContaining('changes a setting')]);
    expect(verse('0.1.2{d} | 9.9.2{d} |')).toEqual([expect.stringContaining('full tab "tune"')]);
  });

  describe('words', () => {
    // Two parts of two bars, with a tie, a rest and a note that carries on a syllable.
    const tune = {
      ...fullTab,
      parts: [
        { id: 'verse', title: 'Verse', tex: '0.1.4 1.1.4 3.1.4 | -.1.2 0.1.4 |', words: 'Oh, may- _ be' },
        { id: 'chorus', title: 'Chorus', tex: 'r.4 0.1.2 | 1.1.2{d} |', words: 'so long' },
      ],
    };
    const strum = { ...fullTab, parts: tune.parts.map(({ id, title }) => ({ id, title, tex: '(0.1 0.2).2{d} | (0.1 0.2).2{d} |' })) };
    const sung = (strummed = strum) =>
      makeContent({}, [{
        id: 's',
        body: '<FullTab arrangement="tune" />\n\n<FullTab arrangement="strum" />',
        publicDomain,
        arrangements: [{ id: 'tune', title: 'T', requires: [], tabs: [], fullTab: tune }, { id: 'strum', title: 'S', requires: [], tabs: [], fullTab: strummed }],
      }]);

    test('go with the notes they are written for, in every arrangement', () => {
      const song = sung().songs.get('s')!;
      const all = [{ tick: 0, text: 'Oh,' }, { tick: 960, text: 'may-' }, { tick: 4800, text: 'be' }, { tick: 6720, text: 'so' }, { tick: 8640, text: 'long' }];
      expect(fullTabWords(song, 'tune')).toEqual(all);
      expect(fullTabWords(song, 'strum')).toEqual(all);
      expect(practiceTabWords(song, { arrangement: 'strum', part: 'chorus' })).toEqual([{ tick: 960, text: 'so' }, { tick: 2880, text: 'long' }]);
      expect(practiceTabWords(song, { arrangement: 'strum', part: 'verse', bars: '2' })).toEqual([{ tick: 1920, text: 'be' }]);
      expect(validateContent(sung())).toEqual([]);
    });

    test('need a syllable for each note, and the same bars in each arrangement', () => {
      expect(validateContent(song({ parts: [{ ...tune.parts[1], words: 'so' }] }))).toEqual([expect.stringContaining('1 syllables for 2 notes')]);
      const shorter = { ...strum, parts: [{ ...strum.parts[0], tex: '(0.1 0.2).2{d} |' }, strum.parts[1]] };
      expect(validateContent(sung(shorter))).toEqual([expect.stringContaining('different bars')]);
    });
  });
});
