'use client';
import Link from 'next/link';
import { useState } from 'react';
import { entryFor } from '@/chords/book';
import { barsToAlphaTex, chordAtSlot, parseChordSpec, SLOTS_PER_BAR } from '@/music/chords';
import type { Progression } from '@/progressions/book';
import { chartInKey, keyName, keyNamed, KEYS, type ProgressionChord } from '@/progressions/numerals';
import { ChordDiagram } from '@/widgets/ChordDiagram';
import { GuitarSoundSelect } from '@/widgets/GuitarSoundSelect';
import { HearButton } from '@/widgets/HearButton';
import { stopAll, useSharedPlayer } from '@/widgets/synth';

const easiestShape = (c: ProgressionChord) => entryFor(c.chord.root.pc, c.chord.quality.id).voicings[0];

/** A progression's bars in a key of your choice, playable on a loop with the sounding chord lit up, and a shape for each chord. */
export function ProgressionPlayer({ progression }: { progression: Progression }) {
  const { mode, chart, tempo, strum, swing } = progression;
  const [key, setKey] = useState(() => keyNamed(progression.key, mode));
  const player = useSharedPlayer();
  const bars = chartInKey(chart, key, mode);
  const tex = barsToAlphaTex(bars.map((bar) => bar.map((c) => parseChordSpec(easiestShape(c).frets))), strum, tempo, swing);
  const chords = [...new Map(bars.flat().map((c) => [c.symbol, c])).values()];

  const isSounding = (bar: number, chord: number) => {
    if (!player.sounding) return false;
    const { index } = player.sounding;
    return Math.floor(index / SLOTS_PER_BAR) === bar && chordAtSlot(index % SLOTS_PER_BAR, bars[bar].length) === chord;
  };

  return (
    <>
      <section className="mb-12 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm" aria-label="Play the progression">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {bars.map((bar, b) => (
            <li key={b} aria-label={`Bar ${b + 1}`} className="flex gap-1 rounded-xl bg-stone-50 p-1 ring-1 ring-stone-200">
              {bar.map((c, i) => {
                const sounding = isSounding(b, i);
                return (
                  <div key={i} data-sounding={sounding || undefined} className={`min-w-0 flex-1 rounded-lg px-1 py-3 text-center ${sounding ? 'bg-amber-200' : ''}`}>
                    <span className={`block font-semibold ${bar.length > 1 ? 'text-lg' : 'text-xl'}`}>{c.symbol}</span>
                    <span className="block text-sm text-stone-500">{c.numeral}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <HearButton tex={tex} label="Hear it (loops)" loop player={player} />
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            Key
            <select
              value={key.name}
              onChange={(e) => {
                // What's playing is in the old key.
                if (player.owns) void stopAll();
                setKey(keyNamed(e.target.value, mode));
              }}
              className="min-h-11 rounded-full bg-white px-3 py-2 ring-1 ring-stone-200"
            >
              {KEYS[mode].map((k) => <option key={k.name} value={k.name}>{keyName(k, mode)}</option>)}
            </select>
          </label>
          <GuitarSoundSelect className="min-h-11 rounded-full bg-white px-3 py-2 ring-1 ring-stone-200" />
          <span className="text-sm text-stone-500">{tempo} bpm{swing ? ', swung' : ''} · each box is one bar</span>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">The chords in {keyName(key, mode)}</h2>
        <p className="mb-4 text-stone-600">The easiest shape for each. Open a chord to see other shapes and chords you can swap in.</p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {chords.map((c) => {
            const shape = easiestShape(c);
            return (
              <li key={c.symbol} className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-sm">
                <ChordDiagram name={c.symbol} frets={shape.frets} fingers={shape.fingers} barre={shape.barre} />
                <Link href={`/chords/${c.chord.slug}`} className="text-sm font-medium text-amber-700 hover:underline">{c.symbol} in the chord book</Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
