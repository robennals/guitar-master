'use client';
import { useEffect, useRef } from 'react';
import type { CountInBar, CountInClick } from './count-in';

/** How wide the empty bar is drawn, at normal size. */
export const COUNT_IN_WIDTH = 150;

interface Props {
  bar: CountInBar;
  width: number;
  counting: boolean;
  /** The latest click, once the count-in has made one. */
  click: CountInClick | null;
}

/** An empty bar before the notes, numbered with its beats, which a cursor crosses during the count-in. */
export function CountInStaff({ bar, width, counting, click }: Props) {
  const cursor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!click) return;
    const at = (beat: number) => ({ left: `${(beat / bar.beats) * 100}%` });
    const sweep = cursor.current?.animate([at(click.beat), at(click.beat + 1)], { duration: click.ms, fill: 'forwards' });
    return () => sweep?.cancel();
  }, [click, bar.beats]);

  const top = bar.staves[0].y;
  const last = bar.staves[bar.staves.length - 1];
  return (
    // Opaque: when playing on from mid-tab, it covers the notes already played.
    <div
      data-count-in
      aria-hidden
      className="pointer-events-none absolute z-10 bg-white"
      style={{ left: bar.endX - width, width, top, height: last.y + last.h - top }}
    >
      {bar.staves.map((s) => (
        <div key={s.y} className="absolute inset-x-0 flex flex-col justify-between border-l border-stone-400" style={{ top: s.y - top, height: s.h }}>
          {Array.from({ length: s.lines }, (_, i) => <div key={i} className="h-px bg-stone-300" />)}
        </div>
      ))}
      <div className="absolute inset-0 flex items-center">
        {Array.from({ length: bar.beats }, (_, i) => (
          <span key={i} className="flex-1 text-left">
            <span
              data-counting={click?.beat === i || undefined}
              className={`bg-white px-1 text-lg font-semibold tabular-nums ${click?.beat === i ? 'text-amber-700' : 'text-stone-400'}`}
            >
              {i + 1}
            </span>
          </span>
        ))}
      </div>
      {counting && <div ref={cursor} data-count-cursor className="absolute inset-y-0 w-[3px] bg-amber-600/85" />}
    </div>
  );
}
