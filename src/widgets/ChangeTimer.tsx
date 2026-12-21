'use client';
import { useEffect, useState } from 'react';
import { useProgress } from '@/progress/ProgressProvider';

interface Props {
  from: string;
  to: string;
  /** Where the learner's best count is saved, e.g. "changes:em-c". */
  scoreKey: string;
  seconds?: number;
}

/**
 * "One-minute changes": switch between two chords as many times as you can
 * cleanly in a minute, counting each change, then type your count.
 */
export function ChangeTimer({ from, to, scoreKey, seconds = 60 }: Props) {
  const { snapshot, apply } = useProgress();
  const best = snapshot.scores[scoreKey];
  const [left, setLeft] = useState<number | null>(null);
  const [count, setCount] = useState('');
  const [saved, setSaved] = useState<number | null>(null);

  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const running = left !== null && left > 0;
  const done = left === 0;

  return (
    <figure className="my-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-medium">One-minute changes: {from} ↔ {to}</span>
        {best !== undefined && <span className="text-sm text-stone-600">Your best: {best}</span>}
      </div>
      {!running && !done && (
        <button type="button" className="min-h-11 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 transition hover:bg-amber-400" onClick={() => { setLeft(seconds); setSaved(null); setCount(''); }}>
          Start the {seconds}-second timer
        </button>
      )}
      {running && <p className="text-4xl font-bold tabular-nums" aria-live="polite">{left}s</p>}
      {done && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(count);
            if (!Number.isInteger(n) || n < 0) return;
            void apply({ kind: 'score', key: scoreKey, score: n });
            setSaved(n);
            setLeft(null);
          }}
        >
          <label className="flex items-center gap-2">
            Time! How many clean changes?
            <input className="w-20 rounded-md border border-stone-300 px-2 py-2" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ''))} autoFocus />
          </label>
          <button className="min-h-11 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 transition hover:bg-amber-400">Save</button>
        </form>
      )}
      {saved !== null && <p className="mt-2 text-sm text-stone-700">Saved {saved}. Aim to beat it tomorrow.</p>}
    </figure>
  );
}
