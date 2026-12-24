'use client';
import type { CursorPath } from './steady-cursor';

interface Props {
  path: CursorPath;
  /** When each beat falls, in ticks. */
  beats: number[];
  /** The beat being clicked, from 0. */
  current: number | null;
  /** False when the learner has turned the count-in off, so there's nothing to count. */
  on: boolean;
}

/**
 * Covers the empty bar at the start of the tab, so it reads as time to get
 * ready and not as notes to play: no strings, just the beats to count.
 */
export function CountInPanel({ path, beats, current, on }: Props) {
  const beatWidth = (beats.length > 1 ? beats[1] - beats[0] : 0) * path.pxPerTick;
  const size = Math.min(beatWidth * 0.62, path.h * 0.5, 44);
  // Just past the time signature, which sits right before the first beat.
  const left = path.x0 - size / 4;
  return (
    <div aria-hidden data-count-in className="pointer-events-none absolute z-10 bg-white" style={{ left, width: path.musicX - left - 1, top: path.y - 4, height: path.h + 8 }}>
      {on && (
        <>
          <span className="absolute inset-x-0 top-0 text-center text-xs font-medium text-stone-500">Count in</span>
          {beats.map((tick, i) => (
            <span
              key={tick}
              data-counting={current === i || undefined}
              className={`absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-semibold tabular-nums ${current === i ? 'bg-amber-500 text-stone-950' : 'bg-stone-100 text-stone-500'}`}
              style={{ left: path.x0 + tick * path.pxPerTick - left, width: size, height: size, fontSize: size * 0.5 }}
            >
              {i + 1}
            </span>
          ))}
        </>
      )}
    </div>
  );
}
