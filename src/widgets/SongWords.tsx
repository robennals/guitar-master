import type { SungWord } from '@/content/song-words';
import type { CursorPath } from './steady-cursor';

const FONT_SIZE = { min: 9, max: 15 };
/** Roughly how wide a letter is, as a share of the font size. */
const LETTER_WIDTH = 0.52;

/** The biggest font size, before scaling, that keeps neighbouring words apart. */
export function wordSize(words: SungWord[], pxPerTick: number): number {
  let size = FONT_SIZE.max;
  words.slice(1).forEach((word, i) => {
    const before = words[i];
    // Words are centred on their notes, with a space between them.
    const letters = (before.text.length + word.text.length) / 2 + 1;
    size = Math.min(size, ((word.tick - before.tick) * pxPerTick) / (letters * LETTER_WIDTH));
  });
  return Math.max(FONT_SIZE.min, size);
}

interface Props {
  words: SungWord[];
  path: CursorPath;
  scale: number;
  /** Where the exercise starts and ends, in ticks. */
  start: number;
  end: number;
}

/** The words to a song, under the notes they're sung to. The start is written again after the end, as the tab is, to show what a loop goes back to. */
export function SongWords({ words, path, scale, start, end }: Props) {
  const size = wordSize(words, path.pxPerTick / scale) * scale;
  const previewEnd = path.previewWidth / path.pxPerTick;
  const shown = [
    ...words.map(({ tick, text }) => ({ text, tick: start + tick })),
    ...words.filter(({ tick }) => tick < previewEnd).map(({ tick, text }) => ({ text, tick: end + tick })),
  ];
  return (
    <div data-words className="relative font-medium text-stone-800" style={{ height: FONT_SIZE.max * 1.6 * scale, fontSize: size }}>
      {shown.map(({ tick, text }) => (
        <span key={tick} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: path.x0 + tick * path.pxPerTick }}>
          {text}
        </span>
      ))}
    </div>
  );
}
