import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { addClicks, blankCountInBar, countInBeats, countInTicks, endTick, playFrom, withCountInBar } from '@/widgets/count-in';

function read(tex: string) {
  const settings = new alphaTab.Settings();
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, settings);
  return { score: importer.readScore(), settings };
}

test('the empty bar comes before the notes, in the same time signature, and is left out of the numbering', () => {
  const { score, settings } = read(withCountInBar('\\tempo 80 \\ts 3 4 . 0.3.2 0.3.4 | 1.2.2{d}'));
  blankCountInBar(alphaTab, score, settings);
  expect(score.masterBars.map((b) => b.barNumberText)).toEqual(['', '1', '2']);
  expect(score.tracks[0].staves[0].bars[0].isEmpty).toBe(true);
  expect(countInTicks(score)).toBe(3 * 960);
  expect(endTick(score)).toBe(9 * 960);
  expect(countInBeats(score)).toEqual([0, 960, 1920]);
});

test('tab with no settings of its own can have a count-in bar too', () => {
  expect(read(withCountInBar('0.6.1 | 0.6.1')).score.masterBars).toHaveLength(3);
});

test('each beat of the empty bar clicks, and none after it', () => {
  const { score } = read(withCountInBar('\\tempo 80 . 0.6.1'));
  const midi = new alphaTab.midi.MidiFile();
  addClicks(alphaTab, midi, score);
  expect(midi.events.filter((e) => e instanceof alphaTab.midi.NoteOnEvent).map((e) => e.tick)).toEqual([0, 960, 1920, 2880]);
});

test('playing starts a bar early with the count-in on, and never in the empty bar with it off', () => {
  const bar = 3840;
  expect(playFrom(bar, true, bar)).toBe(0);
  expect(playFrom(10_000, true, bar)).toBe(10_000 - bar);
  expect(playFrom(0, false, bar)).toBe(bar);
  expect(playFrom(10_000, false, bar)).toBe(10_000);
});
