import { expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { newSongChords, sequenceErrors, songErrors } from '@/content/sequence';
import { makeContent } from '../helpers/content';

test('lessons only use chords and techniques that they, or lessons before them, teach', () => {
  // LESSONS=open-chord-a,open-chord-d checks just those.
  const only = process.env.LESSONS?.split(',');
  const errors = sequenceErrors(loadContent()).filter((e) => !only || only.some((id) => e.startsWith(`${id}:`)));
  expect(errors).toEqual([]);
});

test('each way of playing a song only uses what its own skills teach', () => {
  const only = process.env.SONGS?.split(',');
  const errors = songErrors(loadContent()).filter((e) => !only || only.some((id) => e.startsWith(`${id}/`) || e.startsWith(`${id}:`)));
  expect(errors).toEqual([]);
});

const G = '<ChordDiagram name="G" frets="320003" fingers="320004" />';
const tab = (tex: string, hand?: string) => `<TabPlayer title="t"${hand ? ` hand="${hand}"` : ''} tex="${tex}" />`;

/** What's wrong with a lesson that comes after one called "before", and after the ones on reading charts and tab. */
function errorsIn(body: string, before: { id?: string; newChords?: string[]; body?: string } = {}) {
  const { id = 'before', ...skill } = before;
  const basics = { 'open-chord-em': [], 'reading-tab': [] };
  return sequenceErrors(makeContent({ ...basics, [id]: Object.keys(basics), lesson: [...Object.keys(basics), id] }, [], { [id]: skill, lesson: { body } }));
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

test('tab has to be taught before a lesson shows any', () => {
  const errors = sequenceErrors(makeContent({ lesson: [] }, [], { lesson: { body: tab('. 0.6.4 0.6.4') } }));
  expect(errors).toEqual([expect.stringContaining('Uses tab')]);
});

test('notes above fret 4, and notes further apart than a hand, are skills of their own', () => {
  expect(errorsIn(tab('. 5.6.4 7.6.4', 'any'))).toEqual([expect.stringContaining('notes above fret 4')]);
  expect(errorsIn(tab('. 5.6.4 7.6.4', 'any'), { id: 'higher-positions' })).toEqual([]);
  expect(errorsIn(tab('. 1.6.4 5.6.4', 'any'), { id: 'higher-positions' })).toEqual([expect.stringContaining('moves along the neck')]);
});

test('jargon is explained by an earlier lesson, or links to the one that will', () => {
  expect(errorsIn('PM means a palm mute.')).toEqual([expect.stringContaining('"palm-muting"')]);
  expect(errorsIn('PM means a [palm mute](/skills/palm-muting).')).toEqual([]);
  expect(errorsIn('PM means a palm mute.', { id: 'palm-muting' })).toEqual([]);
});

test('every tab says how the fretting hand plays it, unless that is obvious', () => {
  expect(errorsIn(tab('. 1.6.4 3.6.4'))).toEqual([expect.stringContaining('needs hand=')]);
  expect(errorsIn(tab('. 0.6.4 0.5.4'))).toEqual([]);
});

test("a song says which of its chords no lesson before it teaches", () => {
  const arrangement = { id: 'strum', title: 'Strummed', requires: ['g'], tabs: [] };
  const body = `## Playing it\n\n${G}\n\n<ChordDiagram name="D6/9 (easy)" frets="200200" fingers="200300" />`;
  const c = makeContent({ g: [] }, [{ id: 's', arrangements: [arrangement], body }], { g: { newChords: ['320003/320004'] } });
  expect(newSongChords(c, [...c.songs.values()][0])).toEqual({ strum: ['D6/9'] });
});
