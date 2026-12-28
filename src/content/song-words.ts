import { noteTiming, type NoteTiming } from '@/music/tex';
import { barRange, fullTabOf, partOf, type TabSlice } from './full-tab';
import type { SongMeta } from './types';

/** A word, or a syllable of one, and when it's sung, in ticks from the start of the tab it goes with. */
export interface SungWord {
  tick: number;
  text: string;
}

interface PartWords {
  words: SungWord[];
  timing: NoteTiming;
}

/** The words to a part of the song, timed by the notes of the arrangement they're written with. Null if it has none. */
function partWords(song: SongMeta, partId: string): PartWords | null {
  for (const { fullTab } of song.arrangements) {
    const part = fullTab?.parts.find((p) => p.id === partId);
    if (!fullTab || !part?.words) continue;
    const timing = noteTiming(`${fullTab.setup} . ${part.tex}`);
    const syllables = part.words.trim().split(/\s+/);
    if (syllables.length !== timing.notes.length) throw new Error(`Part "${partId}" has ${syllables.length} syllables for ${timing.notes.length} notes`);
    const words = syllables.map((text, i) => ({ text, tick: timing.notes[i] })).filter(({ text }) => text !== '_');
    return { words, timing };
  }
  return null;
}

/** The words to a whole arrangement. */
export function fullTabWords(song: SongMeta, arrangement: string): SungWord[] {
  const { setup, parts } = fullTabOf(song, arrangement);
  let partStart = 0;
  return parts.flatMap(({ id, tex }) => {
    const { bars } = noteTiming(`${setup} . ${tex}`);
    const sung = partWords(song, id);
    if (sung && String(sung.timing.bars) !== String(bars)) throw new Error(`Part "${id}" of "${arrangement}" has different bars from the one its words are written with`);
    const words = (sung?.words ?? []).map(({ text, tick }) => ({ text, tick: partStart + tick }));
    partStart += bars[bars.length - 1];
    return words;
  });
}

/** The words to the bars a `<PracticeTab>` shows. */
export function practiceTabWords(song: SongMeta, slice: TabSlice): SungWord[] {
  const { from, to } = barRange(partOf(fullTabOf(song, slice.arrangement), slice.part), slice.bars);
  const sung = partWords(song, slice.part);
  if (!sung) return [];
  const [start, end] = [sung.timing.bars[from - 1], sung.timing.bars[to]];
  return sung.words.filter(({ tick }) => tick >= start && tick < end).map(({ text, tick }) => ({ text, tick: tick - start }));
}
