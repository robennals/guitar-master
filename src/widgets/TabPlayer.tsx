'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { checkTex } from '@/music/tex';
import { createApi, type AlphaTabApi } from './alphatab';

interface Props {
  tex: string;
  title?: string;
  /** Starting speed as a percentage of the written tempo. */
  speed?: number;
  loop?: boolean;
  /** An ear-training exercise whose tab is the answer: printouts replace it with a pointer to the app. */
  listenOnly?: boolean;
  /** Also draw standard notation above the tab, for lessons on reading music. */
  notation?: boolean;
}

/**
 * Shows tab for an exercise and plays it, with a cursor moving through the
 * notes. Controls: play/pause, speed, loop, metronome and count-in.
 */
export function TabPlayer({ tex, title, speed = 100, loop = false, notation = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const texError = useMemo(() => checkTex(tex), [tex]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const error = texError ?? loadError;
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(speed);
  const [looping, setLooping] = useState(loop);
  const [metronome, setMetronome] = useState(false);
  const [countIn, setCountIn] = useState(true);

  useEffect(() => {
    if (error || !host.current) return;
    let cancelled = false;
    // Each run draws into its own element, so a torn-down player can't wipe a newer one's drawing.
    const surface = document.createElement('div');
    host.current.appendChild(surface);
    createApi(surface, { showTab: true, notation }).then((a) => {
      if (cancelled) return a.destroy();
      api.current = a;
      a.error.on((e) => setLoadError(e.message));
      a.playerReady.on(() => setReady(true));
      a.playerStateChanged.on((e) => setPlaying(e.state === 1));
      a.tex(tex);
    }, (e: unknown) => {
      if (!cancelled) setLoadError(`the player failed to load (${e instanceof Error ? e.message : String(e)})`);
    });
    return () => {
      cancelled = true;
      api.current?.destroy();
      api.current = null;
      surface.remove();
    };
  }, [tex, texError, notation]);

  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.playbackSpeed = pct / 100;
    a.isLooping = looping;
    a.metronomeVolume = metronome ? 1 : 0;
    a.countInVolume = countIn ? 1 : 0;
  }, [pct, looping, metronome, countIn, ready]);

  if (error) {
    return (
      <div role="alert" className="my-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        This exercise couldn&apos;t be read: {error}
      </div>
    );
  }

  const toggle = 'rounded-md border px-3 py-2 text-sm min-h-11';
  const on = 'border-amber-600 bg-amber-50 text-amber-900';
  const off = 'border-stone-300 text-stone-600';

  return (
    <figure className="my-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      {title && <figcaption className="mb-2 font-medium">{title}</figcaption>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="min-h-11 min-w-24 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
          disabled={!ready}
          onClick={() => api.current?.playPause()}
        >
          {!ready ? 'Loading sound…' : playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className={toggle} onClick={() => api.current?.stop()} disabled={!ready}>
          Stop
        </button>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          Speed
          <input type="range" min={40} max={200} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
          <span className="w-12 tabular-nums">{pct}%</span>
        </label>
        <button type="button" className={`${toggle} ${looping ? on : off}`} aria-pressed={looping} onClick={() => setLooping(!looping)}>
          Loop
        </button>
        <button type="button" className={`${toggle} ${metronome ? on : off}`} aria-pressed={metronome} onClick={() => setMetronome(!metronome)}>
          Metronome
        </button>
        <button type="button" className={`${toggle} ${countIn ? on : off}`} aria-pressed={countIn} onClick={() => setCountIn(!countIn)}>
          Count-in
        </button>
      </div>
      <div className="overflow-x-auto">
        <div ref={host} />
      </div>
    </figure>
  );
}
