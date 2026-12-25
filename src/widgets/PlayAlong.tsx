'use client';
import { useState } from 'react';
import { parseChordSpec, STRING_NAMES } from '@/music/chords';
import { parseSteps, stepsToAlphaTex, type Step } from '@/music/play-along';
import { ChordDiagram } from './ChordDiagram';
import { useScreenAwake } from './screen-awake';
import { playTex, stopAll, useSharedPlayer } from './synth';

interface Props {
  /** Chord shape, as for ChordDiagram. "000000" is no chord at all: just the open strings. */
  name: string;
  frets: string;
  fingers?: string;
  /** The strings to strike on each beat, thickest = 6: "6 321 321 321". "-" is a silent beat. */
  pattern: string;
  /** Beats a minute. */
  tempo?: number;
  /** Beats in a bar, for the count under each one; leave out for a pattern that just goes round. */
  count?: number;
}

const SPEEDS = [60, 80, 100] as const;

/**
 * Something to play along with before a learner can read tab: it loops, and
 * each beat lights up the strings to strike, on the chord's chart and as a row
 * of beats.
 */
export function PlayAlong({ name, frets, fingers, pattern, tempo = 80, count }: Props) {
  const player = useSharedPlayer();
  useScreenAwake(player.owns);
  const [speed, setSpeed] = useState<number>(80);
  const steps = parseSteps(pattern);
  const spec = parseChordSpec(frets, fingers);
  const texAt = (pct: number) => stepsToAlphaTex(steps, spec, Math.round((tempo * pct) / 100));

  const play = (pct: number) => void playTex(texAt(pct), { loop: true, owner: player.owner });
  function choose(pct: number) {
    setSpeed(pct);
    if (player.owns) play(pct);
  }

  return (
    <figure className="play-along m-auto flex flex-wrap items-center justify-center gap-x-10 gap-y-3 p-4 max-sm:portrait:p-2 short:flex-nowrap short:gap-x-6 short:py-1">
      <ChordDiagram name={name} frets={frets} fingers={fingers} player={player} hearIt={false} />
      <div className="min-w-0">
        <ol className="flex flex-wrap gap-1.5" aria-label="What to strike on each beat">
          {steps.map((step, i) => {
            const now = player.sounding?.index === i;
            return (
              <li key={i} aria-label={describe(step)} data-sounding={now || undefined} className={`flex w-14 flex-col items-center rounded-xl py-2 max-sm:w-12 ${now ? 'bg-amber-300' : 'bg-stone-100'}`}>
                <Strings step={step} />
                {count && <span className="mt-1 text-sm font-semibold text-stone-600 tabular-nums">{(i % count) + 1}</span>}
              </li>
            );
          })}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-2 short:mt-2">
          <button
            data-interactive
            type="button"
            className="min-h-11 min-w-24 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 transition hover:bg-amber-400"
            onClick={() => (player.owns ? void stopAll() : play(speed))}
          >
            {player.owns ? 'Stop' : 'Play'}
          </button>
          <span data-interactive role="group" aria-label="Speed" className="flex gap-1">
            {SPEEDS.map((pct) => (
              <button key={pct} type="button" aria-pressed={speed === pct} className={`min-h-11 rounded-full px-3 text-sm ring-1 ${speed === pct ? 'bg-amber-50 text-amber-900 ring-amber-600' : 'text-stone-700 ring-stone-300'}`} onClick={() => choose(pct)}>
                {pct}%
              </button>
            ))}
          </span>
        </div>
      </div>
    </figure>
  );
}

function describe(step: Step): string {
  if (!step.length) return 'silent';
  if (step.length === 6) return 'strum every string';
  return `${step.length > 1 ? 'strum ' : ''}${step.map((i) => STRING_NAMES[i]).join(', ')}`;
}

/** The six strings the way a chord chart shows them, thickest on the left, with the ones to strike filled in. */
function Strings({ step }: { step: Step }) {
  return (
    <svg viewBox="0 0 48 40" className="w-12 max-sm:w-10" aria-hidden>
      {STRING_NAMES.map((string, i) => (
        <line key={string} x1={6 + i * 7.2} x2={6 + i * 7.2} y1="3" y2="37" strokeLinecap="round" strokeWidth={step.includes(i) ? 5 : 1.5} className={step.includes(i) ? 'stroke-stone-900' : 'stroke-stone-400'} />
      ))}
    </svg>
  );
}
