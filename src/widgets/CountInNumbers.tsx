'use client';
import type { CursorPath } from './steady-cursor';

/** The numbers to count in the empty bar at the start of the tab. `beats` says when each falls, in ticks. */
export function CountInNumbers({ path, beats, current }: { path: CursorPath; beats: number[]; current: number | null }) {
  return beats.map((tick, i) => (
    <span
      key={tick}
      aria-hidden
      data-counting={current === i || undefined}
      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 bg-white px-1 text-lg font-semibold tabular-nums ${current === i ? 'text-amber-700' : 'text-stone-400'}`}
      style={{ left: path.x0 + tick * path.pxPerTick, top: path.y + path.h / 2 }}
    >
      {i + 1}
    </span>
  ));
}
