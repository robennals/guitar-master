'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { lookUpChord } from '@/chords/book';
import { pitchClasses } from '@/chords/theory';
import { ChangeCounter } from '@/music/chord-changes';
import { useProgress } from '@/progress/ProgressProvider';
import { DeadMicrophone } from './MicSetup';
import { useHearing } from './use-hearing';

interface Props {
  from: string;
  to: string;
  /** Where the learner's best count is saved, e.g. "changes:em-c". */
  scoreKey: string;
  seconds?: number;
  /** Called when the time is up with how many clean changes the microphone heard. The learner's own count doesn't call it. */
  onHeard?: (count: number) => void;
}

/** 'waiting': listening for the first chord, which starts the clock, so the learner has both hands free. */
type Phase = 'idle' | 'waiting' | 'running' | 'done';

const PRIMARY = 'min-h-11 rounded-full bg-amber-500 px-5 py-2 font-semibold whitespace-nowrap text-stone-950 transition hover:bg-amber-400';
const SECONDARY = 'min-h-11 rounded-full border border-stone-300 px-5 py-2 whitespace-nowrap text-stone-700';

/** The two chords' notes, or null if they can't be told apart by ear: a chord the book doesn't have, or two shapes of the same one. */
function chordsToHear(from: string, to: string): [Set<number>, Set<number>] | null {
  const [a, b] = [from, to].map((name) => {
    // Lessons say which shape they mean in brackets: "F (barre)".
    const entry = lookUpChord(name.replace(/\s*\(.*\)$/, ''));
    return entry && pitchClasses(entry.chord);
  });
  if (!a || !b || (a.size === b.size && [...a].every((pc) => b.has(pc)))) return null;
  return [a, b];
}

/**
 * "One-minute changes": switch between two chords as many times as you can
 * cleanly in a minute. It can listen and count the clean changes itself, or
 * the learner counts and types the number in.
 */
export function ChangeTimer({ from, to, scoreKey, seconds = 60, onHeard }: Props) {
  const { snapshot, apply } = useProgress();
  const best = snapshot.scores[scoreKey];
  const chords = useMemo(() => chordsToHear(from, to), [from, to]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [left, setLeft] = useState(seconds);
  const [heard, setHeard] = useState<{ count: number; current: 0 | 1 | null }>({ count: 0, current: null });
  const [answer, setAnswer] = useState('');
  const [saved, setSaved] = useState<number | null>(null);
  const counter = useRef<ChangeCounter | null>(null);
  // Listens from when the microphone opens until the time is up.
  const mic = useHearing((moment) => {
    if (!counter.current?.hear(moment)) return;
    setHeard({ count: counter.current.count, current: counter.current.current });
    setAnswer(String(counter.current.count));
    setPhase((p) => (p === 'waiting' ? 'running' : p));
  });

  useEffect(() => {
    if (phase !== 'running') return;
    if (left <= 0) {
      if (mic.listening) onHeard?.(heard.count);
      mic.stop();
      setPhase('done');
      return;
    }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);

  function start(next: 'waiting' | 'running') {
    setLeft(seconds);
    setSaved(null);
    setHeard({ count: 0, current: null });
    setAnswer(next === 'waiting' ? '0' : '');
    setPhase(next);
  }

  async function startListening() {
    if (!chords) return;
    counter.current = new ChangeCounter(chords);
    if (await mic.start()) start('waiting');
  }

  function cancel() {
    mic.stop();
    setPhase('idle');
  }

  const listened = heard.current !== null;

  return (
    <figure className="my-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-medium">One-minute changes: {from} ↔ {to}</span>
        {best !== undefined && <span className="text-sm text-stone-600">Your best: {best}</span>}
      </div>
      {phase === 'idle' && (
        <div className="flex flex-wrap gap-2">
          {chords && (
            <button type="button" className={`${PRIMARY} flex items-center gap-1.5`} onClick={() => void startListening()}>
              <Mic className="size-4" aria-hidden />
              Listen and count for me
            </button>
          )}
          <button type="button" className={chords ? SECONDARY : PRIMARY} onClick={() => start('running')}>
            {chords ? 'I’ll count' : `Start the ${seconds}-second timer`}
          </button>
        </div>
      )}
      {mic.error && <p role="alert" className="mt-2 text-sm text-red-800">Couldn’t listen: {mic.error}</p>}
      {mic.dead && <DeadMicrophone />}
      {phase === 'waiting' && <p className="text-lg">Strum {from} to start the clock.</p>}
      {phase === 'running' && (
        <div className="flex items-baseline gap-8">
          <p className="text-4xl font-bold tabular-nums">{left}s</p>
          {mic.listening && (
            <p className="text-lg" aria-live="polite">
              <span className="text-4xl font-bold tabular-nums text-amber-700">{heard.count}</span> clean {heard.count === 1 ? 'change' : 'changes'}
              {listened && <> · next: <strong>{heard.current === 0 ? to : from}</strong></>}
            </p>
          )}
        </div>
      )}
      {(phase === 'waiting' || phase === 'running') && (
        <button type="button" className={`${SECONDARY} mt-3`} onClick={cancel}>Cancel</button>
      )}
      {phase === 'done' && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(answer);
            if (answer === '' || !Number.isInteger(n)) return;
            void apply({ kind: 'score', key: scoreKey, score: n });
            setSaved(n);
            setPhase('idle');
          }}
        >
          <label className="flex items-center gap-2">
            {listened ? 'Time! Clean changes heard (correct it if I miscounted):' : 'Time! How many clean changes?'}
            <input className="w-20 rounded-md border border-stone-300 px-2 py-2" inputMode="numeric" value={answer} onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))} autoFocus />
          </label>
          <button className={PRIMARY}>Save</button>
        </form>
      )}
      {saved !== null && <p className="mt-2 text-sm text-stone-700">Saved {saved}. Aim to beat it tomorrow.</p>}
    </figure>
  );
}
