import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { loadLevelTests } from '@/content/level-test';
import { loadContent } from '@/content/load';
import { extractTex } from '@/content/validate';
import { blankCountInBar, countInTicks, endTick, withCountInBar } from '@/widgets/count-in';
import { markLoopPreview, withLoopPreview } from '@/widgets/loop-preview';

function read(tex: string) {
  const settings = new alphaTab.Settings();
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, settings);
  return { score: importer.readScore(), settings };
}

/** What a bar looks like: its time signature and feel, and each beat's length and notes. */
function drawn(score: alphaTab.model.Score, i: number) {
  const { timeSignatureNumerator, timeSignatureDenominator, tripletFeel } = score.masterBars[i];
  const beats = score.tracks[0].staves[0].bars[i].voices[0].beats.map((b) => [b.duration, b.dots, b.chord?.name, b.text, b.notes.map((n) => [n.string, n.fret])]);
  return { timeSignatureNumerator, timeSignatureDenominator, tripletFeel, beats };
}

test('the first bar is drawn again after the end, numbered 1, and playing stops before it', () => {
  const { score, settings } = read(withCountInBar(withLoopPreview('\\tempo 80 \\ts 3 4 . 0.3.2 0.3.4 | 1.2.2{d}')));
  markLoopPreview(alphaTab, score);
  blankCountInBar(alphaTab, score, settings);
  expect(score.masterBars.map((b) => b.barNumberText)).toEqual(['', '1', '2', '1']);
  expect(drawn(score, 3)).toEqual(drawn(score, 1));
  expect(countInTicks(score)).toBe(3 * 960);
  expect(endTick(score)).toBe(9 * 960);
});

test('a time signature or swing changed along the way is changed back', () => {
  const { score } = read(withLoopPreview('\\tempo 80 . 0.6.1 | \\ts 2 4 \\tf triplet8th 0.6.8 0.6.8 0.6.4 |'));
  expect(drawn(score, 2)).toEqual(drawn(score, 0));
});

test('a | in a label does not end the bar', () => {
  expect(withLoopPreview("\\tempo 80 . 0.6.1{txt 'a | b'} | 0.5.1 |")).toMatch(/0\.6\.1\{txt 'a \| b'\} +\|$/);
});

test('every tab in the course previews its own first bar, and adds nothing else', () => {
  const { skills, songs } = loadContent();
  const tabs = [...skills.values(), ...songs.values()].flatMap((item) => extractTex(item.body));
  tabs.push(...loadLevelTests().flat().flatMap((part) => (part.kind === 'tab' ? [part.tex] : [])));
  expect(tabs.length).toBeGreaterThan(500);
  for (const tex of tabs) {
    const before = read(tex).score;
    const after = read(withLoopPreview(tex)).score;
    const bars = before.masterBars.length;
    expect(after.masterBars.length, tex).toBe(bars + 1);
    expect(drawn(after, bars), tex).toEqual(drawn(before, 0));
    for (let i = 0; i < bars; i++) expect(drawn(after, i), tex).toEqual(drawn(before, i));
  }
});
