'use client';
import { useState } from 'react';
import { Mic } from 'lucide-react';
import { nearestString, tunerPitch } from '@/music/calibrate';
import { stringToAlphaTex, parseChordSpec, STRING_NAMES } from '@/music/chords';
import { getListenSettings, silenceLevel } from './listen-settings';
import { DeadMicrophone } from './SoundCheck';
import { playTex } from './synth';
import { useHearing } from './use-hearing';

/** This close (in cents) is in tune. */
const IN_TUNE_CENTS = 6;
/** Off the end of the dial. */
const DIAL_CENTS = 100;
/** Keep showing the last note for this many moments after it dies away. */
const HOLD_MOMENTS = 20;
const OPEN_STRINGS = parseChordSpec('000000');

/** Tunes the guitar: finds the string being plucked, and says whether to tighten or loosen it. */
export function Tuner() {
  const [reading, setReading] = useState<{ string: number; cents: number } | null>(null);
  const [tuned, setTuned] = useState<ReadonlySet<number>>(new Set());
  const [quiet, setQuiet] = useState(0);
  const mic = useHearing((_heard, _level, frame, sampleRate) => {
    const midi = tunerPitch(frame, sampleRate, silenceLevel(getListenSettings()));
    if (midi === null) {
      setQuiet(quiet + 1);
      if (quiet > HOLD_MOMENTS) setReading(null);
      return;
    }
    setQuiet(0);
    const found = nearestString(midi);
    setReading(found);
    const isTuned = Math.abs(found.cents) <= IN_TUNE_CENTS;
    if (isTuned !== tuned.has(found.string)) {
      const next = new Set(tuned);
      if (isTuned) next.add(found.string);
      else next.delete(found.string);
      setTuned(next);
    }
  });

  const off = reading ? Math.max(-DIAL_CENTS, Math.min(DIAL_CENTS, reading.cents)) : 0;
  const inTune = reading !== null && Math.abs(reading.cents) <= IN_TUNE_CENTS;
  const advice = !reading ? 'Pluck one string and let it ring.' : inTune ? 'In tune' : reading.cents < 0 ? 'Too low: tighten it' : 'Too high: loosen it';

  return (
    <figure className="m-auto w-full max-w-lg p-4 text-center short:py-1">
      <p className="text-5xl font-semibold short:text-3xl" aria-live="polite">{reading ? STRING_NAMES[6 - reading.string] : '–'}</p>
      <div className="relative mx-auto my-3 h-9 max-w-md rounded-full bg-stone-200" role="meter" aria-label="How far out of tune" aria-valuemin={-DIAL_CENTS} aria-valuemax={DIAL_CENTS} aria-valuenow={off}>
        <div className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 rounded-full bg-green-200" />
        {reading && <div className={`absolute inset-y-1 w-2 -translate-x-1/2 rounded-full ${inTune ? 'bg-green-700' : 'bg-stone-900'}`} style={{ left: `${50 + (off / DIAL_CENTS) * 47}%` }} />}
      </div>
      <p className={`min-h-7 text-lg font-medium ${inTune ? 'text-green-700' : ''}`} aria-live="polite">{mic.listening || reading ? advice : 'Tune each string until the marker sits in the green.'}</p>
      {mic.dead && <DeadMicrophone />}
      {mic.error && <p role="alert" className="text-sm text-red-800">Couldn’t listen: {mic.error}</p>}
      <div className="my-3 flex justify-center gap-1.5" role="group" aria-label="Hear each string">
        {STRING_NAMES.map((name, i) => (
          <button
            key={name}
            type="button"
            disabled={mic.listening}
            className={`min-h-11 min-w-12 rounded-xl px-1.5 text-sm ring-1 ${tuned.has(6 - i) ? 'bg-green-100 text-green-900 ring-green-600' : 'bg-white ring-stone-300'}`}
            onClick={() => void playTex(stringToAlphaTex(OPEN_STRINGS, i)!)}
          >
            {name}{tuned.has(6 - i) && ' ✓'}
          </button>
        ))}
      </div>
      {mic.listening ? (
        <button type="button" className="min-h-11 rounded-full px-5 font-semibold text-stone-700 ring-1 ring-stone-300" onClick={mic.stop}>Stop listening</button>
      ) : (
        <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-500 px-5 font-semibold text-stone-950 hover:bg-amber-400" onClick={() => void mic.start()}>
          <Mic className="size-4" aria-hidden />
          Start the tuner
        </button>
      )}
    </figure>
  );
}
