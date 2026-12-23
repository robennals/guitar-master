import { describe, expect, test } from 'vitest';
import { countWords, lessonProblems, readLesson } from '@/lesson/cards';

const DONE = '<Done>\n\n- Play it\n\n</Done>';
const block = (tag: string, title: string, ...parts: string[]) => `<${tag} title="${title}">\n\n${parts.join('\n\n')}\n\n</${tag}>`;
const TAB = '<TabPlayer tex="0.6.4" />';
const EM = '<ChordDiagram name="Em" frets="022000" />';

describe('readLesson', () => {
  test('puts widgets and tables beside an explanation, and the rest in its text', () => {
    const table = '| Chord | Notes |\n|---|---|\n| Em | E G B |';
    const { cards } = readLesson([block('Explain', 'Chords', 'First.', EM, '- a list', table), DONE].join('\n\n'));
    expect(cards).toEqual([{ kind: 'explain', title: 'Chords', text: 'First.\n\n- a list', visual: `${EM}\n\n${table}` }]);
  });

  test('splits an exercise into its instruction, what fills the screen, its chords and its notes', () => {
    const { cards, done } = readLesson([block('Exercise', 'Strum', 'Do *this*.', EM, TAB, block('More', 'Why?', 'Because.')), DONE].join('\n\n'));
    expect(cards).toEqual([{ kind: 'exercise', title: 'Strum', text: 'Do *this*.', stage: TAB, chords: EM, notes: [{ title: 'Why?', source: 'Because.' }] }]);
    expect(done).toBe('- Play it');
  });

  test('chords and lists fill the screen themselves when there is no tab', () => {
    const { cards } = readLesson([block('Exercise', 'Read', 'Read it.', EM, '1. One\n2. Two'), DONE].join('\n\n'));
    expect(cards[0]).toMatchObject({ stage: `${EM}\n\n1. One\n2. Two`, chords: '' });
  });

  test.each([
    ['words outside a card', `Hello.\n\n${DONE}`, 'Line 1: everything in a lesson goes inside'],
    ['another widget outside a card', `${TAB}\n\n${DONE}`, 'everything in a lesson goes inside'],
    ['no title', `<Exercise>\n\nPlay.\n\n</Exercise>\n\n${DONE}`, '<Exercise> on line 1 needs a title'],
    ['no checklist', block('Exercise', 'A', 'Play.'), 'ends with <Done>'],
    ['cards after the checklist', `${DONE}\n\n${block('Exercise', 'A', 'Play.')}`, '<Done> must come last'],
  ])('rejects %s', (_, body, message) => {
    expect(() => readLesson(body)).toThrow(message);
  });
});

describe('lessonProblems', () => {
  const problems = (...cards: string[]) => lessonProblems(readLesson([...cards, DONE].join('\n\n')));

  test('a short lesson has none', () => {
    expect(problems(block('Explain', 'Why', 'Because.'), block('Exercise', 'Play', 'Play it.', EM, TAB))).toEqual([]);
  });

  test.each([
    ['a long instruction', [block('Exercise', 'A', 'word '.repeat(41))], '"A" has 41 words; the most is 40'],
    ['a long note', [block('Exercise', 'A', 'Play.', block('More', 'Tip', 'word '.repeat(46)))], '"A", "Tip", has 46 words; the most is 45'],
    ['too many notes', [block('Exercise', 'A', 'Play.', ...['1', '2', '3', '4'].map((t) => block('More', t, 'Tip.')))], '"A" has 4 <More> notes; the most is 3'],
    ['two cards with one name', [block('Exercise', 'A', 'Play.'), block('Exercise', 'A', 'Again.')], 'Two cards are called "A"'],
    ['a long title', [block('Exercise', 'A'.repeat(41), 'Play.')], 'is a longer title than 40 characters'],
    ['two things to play', [block('Exercise', 'A', 'Play.', TAB, TAB)], '"A" has 2 things to play'],
    ['something crowding the tab', [block('Exercise', 'A', 'Play.', TAB, '- a list')], '"A" has something besides chord diagrams sharing the screen'],
    ['no words', [block('Exercise', 'A', TAB)], '"A" has no text'],
    ['nothing to do', [block('Explain', 'A', 'Words.')], 'There are no exercises'],
  ])('finds %s', (_, cards, message) => {
    expect(problems(...cards).join('\n')).toContain(message);
  });
});

test('countWords counts what is read, not links or tags', () => {
  expect(countWords('Play **Em** as in [your first chord](/skills/open-chord-em) – twice.\n\n<Beats pattern="1 1 1 1" />')).toBe(8);
});
