'use client';
import { useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import { STRING_NAMES, parseChordSpec } from '@/music/chords';
import { StrumCounter } from '@/music/chord-changes';
import { ChordDiagram } from './ChordDiagram';
import { DeadMicrophone } from './MicSetup';
import { useHearing } from './use-hearing';

interface Props {
  name: string;
  /** Chord shape, as for ChordDiagram. */
  frets: string;
  fingers?: string;
  barre?: number;
  /** How many clean strums to do. */
  count?: number;
}

/**
 * "Strum it cleanly ten times": the chord's shape and a count. It can listen,
 * counting the strums where every note rang and naming what it didn't hear (or shouldn't have), or
 * the learner taps to count.
 */
export function CleanStrums({ name, frets, fingers, barre, count = 10 }: Props) {
  const counter = useRef<StrumCounter | null>(null);
  const [clean, setClean] = useState(0);
  /** What the last strum heard was missing; empty if it was clean, null before the first. */
  const [missing, setMissing] = useState<string[] | null>(null);
  const [stray, setStray] = useState<string[]>([]);
  const finished = clean >= count;

  const mic = useHearing((heard, level) => {
    const strum = counter.current?.hear(heard, level);
    if (!strum) return;
    setMissing(strum.missing.map((i) => STRING_NAMES[i]));
    setStray(strum.stray.map((i) => STRING_NAMES[i]));
    if (strum.missing.length || strum.stray.length) return;
    const total = clean + 1;
    setClean(total);
    if (total >= count) mic.stop();
  });

  function startAgain() {
    setClean(0);
    setMissing(null);
    setStray([]);
  }

  async function listen() {
    counter.current = new StrumCounter(parseChordSpec(frets));
    startAgain();
    await mic.start();
  }

  const button = 'min-h-11 rounded-full px-5 py-2 font-semibold whitespace-nowrap transition max-sm:portrait:px-4 max-sm:portrait:text-sm';
  return (
    <figure className="clean-strums grid grid-cols-[auto_minmax(0,22rem)] items-center justify-center gap-x-14 p-4 max-sm:portrait:gap-x-4 max-sm:portrait:gap-y-3 max-sm:portrait:p-2 short:grid-cols-[auto_minmax(0,24rem)] short:py-1">
      {/* On a phone held upright the buttons go underneath, where there's width for them. */}
      <div className="row-span-2 max-sm:portrait:row-span-1">
        <ChordDiagram name={name} frets={frets} fingers={fingers} barre={barre} />
      </div>
      <div className="self-end max-sm:portrait:self-center">
        <p aria-live="polite">
          <span className="block text-7xl leading-none font-semibold tabular-nums short:text-5xl">{clean}</span>
          <span className="text-stone-600">of {count} clean strums</span>
        </p>
        <p aria-live="polite" className="my-3 min-h-10 text-sm short:my-0.5 short:min-h-5">
          {mic.error ? (
            <span className="text-red-800">Couldn’t listen: {mic.error}</span>
          ) : finished ? (
            <span className="font-medium text-green-700">That’s {count}.</span>
          ) : mic.dead ? (
            <DeadMicrophone />
          ) : stray.length ? (
            <span className="text-amber-800">Not counted: the {stray.join(' and ')} string rang too. Start the strum further in.</span>
          ) : missing?.length ? (
            <span className="text-amber-800">Not counted: I didn’t hear the {missing.join(' or ')} string.</span>
          ) : missing ? (
            <span className="font-medium text-green-700">Every note rang.</span>
          ) : (
            mic.listening && `Listening. Strum ${name}, then lift off.`
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 self-start max-sm:portrait:col-span-2 max-sm:portrait:justify-center">
        {finished ? (
          <button type="button" className={`${button} bg-amber-500 text-stone-950 hover:bg-amber-400`} onClick={startAgain}>Start again</button>
        ) : mic.listening ? (
          <button type="button" className={`${button} text-stone-700 ring-1 ring-stone-300`} onClick={mic.stop}>Stop listening</button>
        ) : (
          <>
            <button type="button" className={`${button} flex items-center gap-1.5 bg-amber-500 text-stone-950 hover:bg-amber-400`} onClick={() => void listen()}>
              <Mic className="size-4" aria-hidden />
              Listen and count
            </button>
            <button type="button" className={`${button} text-stone-700 ring-1 ring-stone-300`} onClick={() => setClean(clean + 1)}>Count one</button>
          </>
        )}
      </div>
    </figure>
  );
}
