import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { sequenceErrors } from '@/content/sequence';
import { makeContent } from '../helpers/content';

test('lessons only use chords and techniques that they, or lessons before them, teach', () => {
  // LESSONS=open-chord-a,open-chord-d checks just those.
  const only = process.env.LESSONS?.split(',');
  const errors = sequenceErrors(loadContent()).filter((e) => !only || only.some((id) => e.startsWith(`${id}:`)));
  expect(errors).toEqual([]);
});

const G = '<ChordDiagram name="G" frets="320003" fingers="320004" />';
const tab = (tex: string) => `<TabPlayer title="t" tex="${tex}" />`;

/** What's wrong with a lesson that comes after one called "before". */
function errorsIn(body: string, before: { id?: string; newChords?: string[]; body?: string } = {}) {
  const { id = 'before', ...skill } = before;
  return sequenceErrors(makeContent({ [id]: [], lesson: [id] }, [], { [id]: skill, lesson: { body } }));
}

test('a chord has to be taught first, with the same fingers', () => {
  expect(errorsIn(G)).toEqual([expect.stringContaining('Uses the chord shape G')]);
  expect(errorsIn(G, { newChords: ['320003/210003'] })).toHaveLength(1);
  expect(errorsIn(G, { newChords: ['320003/320004'] })).toEqual([]);
});

test('a shape without open strings counts as taught wherever it is on the neck', () => {
  const powerChord = '<ChordDiagram name="A5" frets="577xxx" fingers="134000" />';
  expect(errorsIn(powerChord, { newChords: ['355xxx/134000'] })).toEqual([]);
});

test('timed changes only use chords already met', () => {
  const timer = '<ChangeTimer from="G" to="C" scoreKey="g-c" />';
  expect(errorsIn(timer, { id: 'changing-chords', body: G, newChords: ['320003/320004'] })).toEqual([expect.stringContaining('Times changes to C')]);
});

test('a technique has to be taught first', () => {
  const eighths = tab(". 0.6.8 0.6.8");
  expect(errorsIn(eighths)).toEqual([expect.stringContaining('Uses eighth notes')]);
  expect(errorsIn(eighths, { id: 'strumming-eighth-notes' })).toEqual([]);
});

test('a strummed bar says which chord it is', () => {
  const strum = (chord: string) => tab(`. (0.6 2.5 2.4 0.3 0.2 0.1).4{bd${chord}}`);
  expect(errorsIn(strum(''), { id: 'first-strum' })).toEqual([expect.stringContaining('no chord name')]);
  expect(errorsIn(strum(" ch 'Em'"), { id: 'first-strum' })).toEqual([]);
});
