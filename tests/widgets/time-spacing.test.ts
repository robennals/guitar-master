import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { spaceByTime, timeSpacing } from '@/widgets/time-spacing';

function layOut(tex: string) {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  const score = importer.readScore();
  spaceByTime(score);
  const widths = score.masterBars.map((b) => b.displayWidth);
  let barX = 0;
  // Where each note after the count-in bar is drawn, from the left of the tab.
  const notes = score.tracks[0].staves[0].bars.flatMap((bar, i) => {
    const x = barX;
    barX += widths[i];
    return bar.noteOffset ? bar.voices[0].beats.map((beat) => x + bar.noteOffset!(beat)) : [];
  });
  return { widths, notes, ...timeSpacing(score) };
}

/** The gaps between notes, in quarter notes. */
function gaps({ notes, perTick }: ReturnType<typeof layOut>) {
  return notes.slice(1).map((x, i) => Math.round(((x - notes[i]) / (perTick * 960)) * 1000) / 1000);
}

test('notes are as far apart as they are in time, across barlines too', () => {
  expect(gaps(layOut('| 0.6.4 0.6.4 0.6.2 | 0.6.1 | 0.6.8 0.6.8 0.6.4 0.6.2 | 0.6.1'))).toEqual([1, 1, 2, 4, 0.5, 0.5, 1, 2]);
});

test('a change of time signature keeps the spacing, with room for the new signature before each note', () => {
  const plain = layOut('| 0.6.4 0.6.4 0.6.4 0.6.4 | 0.6.1');
  const changing = layOut('| 0.6.1 | \\ts 3 4 0.6.2{d} | 0.6.4 0.6.4 0.6.4');
  expect(gaps(changing)).toEqual([4, 3, 1, 1]);
  expect(changing.afterBarline).toBeGreaterThan(plain.afterBarline);
});

test('swung eighths are drawn when they sound: long, short', () => {
  expect(gaps(layOut('| \\tf triplet8th 0.6.8 0.6.8 0.6.8 0.6.8 0.6.2'))).toEqual([0.667, 0.333, 0.667, 0.333]);
});

test('an exercise with shorter notes is spread out, so they fit', () => {
  expect(layOut('| 0.6.16 0.6.16 0.6.8 0.6.4 0.6.2').perTick).toBeGreaterThan(layOut('| 0.6.4 0.6.4 0.6.2').perTick);
});
