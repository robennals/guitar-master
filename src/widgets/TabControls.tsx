'use client';
import { LoaderCircle, Mic, Minus, Pause, Play, Plus, Repeat, SlidersHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { GuitarSoundSelect } from './GuitarSoundSelect';
import { tabZoom, ZOOM_RANGE } from './tab-zoom';

const SPEED_RANGE = { min: 40, max: 200, step: 5 };

interface Props {
  ready: boolean;
  playing: boolean;
  onPlayPause: () => void;
  /** Stops, back at the start. */
  onRestart: () => void;
  /** As a percentage of the written tempo. */
  speed: number;
  onSpeed: (speed: number) => void;
  looping: boolean;
  onLoop: (on: boolean) => void;
  metronome: boolean;
  onMetronome: (on: boolean) => void;
  countIn: boolean;
  onCountIn: (on: boolean) => void;
  listening: boolean;
  /** Missing when there's nothing to grade. */
  onListen?: (on: boolean) => void;
  onMicSetup: () => void;
  /** Where the options open, as classes. */
  optionsAt: string;
  /** Goes between the two buttons. */
  children?: ReactNode;
}

const BUTTON = 'flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm whitespace-nowrap ring-1';
const ON = 'bg-amber-50 text-amber-900 ring-amber-600';
const OFF = 'bg-white text-stone-700 ring-stone-300 hover:bg-stone-100';

/** A tab player's controls: Play, and everything else under Options, whose button shows the speed and what's on. */
export function TabControls({ ready, playing, onPlayPause, onRestart, speed, onSpeed, looping, onLoop, metronome, onMetronome, countIn, onCountIn, listening, onListen, onMicSetup, optionsAt, children }: Props) {
  const zoom = tabZoom.use();
  const [open, setOpen] = useState(false);
  const PlayIcon = !ready ? LoaderCircle : playing ? Pause : Play;
  const playLabel = !ready ? 'Loading sound' : playing ? 'Pause' : 'Play';
  const toggle = (label: string, on: boolean, set: (on: boolean) => void) => (
    <button type="button" aria-pressed={on} className={`${BUTTON} ${on ? ON : OFF}`} onClick={() => set(!on)}>
      {label}
    </button>
  );
  return (
    <>
      <button type="button" aria-label={playLabel} title={playLabel} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-amber-500 text-stone-950 transition hover:bg-amber-400 disabled:opacity-50" disabled={!ready} onClick={onPlayPause}>
        <PlayIcon className={`size-5 ${ready ? 'fill-current' : 'animate-spin'}`} aria-hidden />
      </button>
      {children}
      <Options
        open={open}
        setOpen={setOpen}
        at={optionsAt}
        summary={
          <>
            {looping && <Repeat className="size-4" aria-hidden />}
            {listening && <Mic className="size-4" aria-hidden />}
            <span className="text-xs tabular-nums">{speed}%</span>
          </>
        }
      >
        <Stepper name="Speed" value={speed} range={SPEED_RANGE} onChange={onSpeed} less={<Minus className="size-4" aria-hidden />} more={<Plus className="size-4" aria-hidden />} lessLabel="Slower" moreLabel="Faster" />
        <ZoomStepper zoom={zoom} />
        {toggle('Loop', looping, onLoop)}
        {onListen && (
          <button
            type="button"
            className={`${BUTTON} ${listening ? ON : OFF}`}
            aria-pressed={listening}
            disabled={!ready}
            title="Mute the tab and listen to you play it"
            onClick={() => {
              // What it has to say goes above the tab, which the options may cover.
              setOpen(false);
              onListen(!listening);
            }}
          >
            <Mic className="size-4" aria-hidden />
            Listen
          </button>
        )}
        {toggle('Metronome', metronome, onMetronome)}
        {toggle('Count-in', countIn, onCountIn)}
        <button type="button" className={`${BUTTON} ${OFF}`} disabled={!ready} onClick={onRestart}>
          Back to the start
        </button>
        {listening && (
          <button
            type="button"
            className={`${BUTTON} ${OFF}`}
            disabled={!ready}
            onClick={() => {
              setOpen(false);
              onMicSetup();
            }}
          >
            Mic sensitivity
          </button>
        )}
        <GuitarSoundSelect className={`${BUTTON} ${OFF}`} />
      </Options>
    </>
  );
}

function ZoomStepper({ zoom }: { zoom: number }) {
  return (
    <Stepper
      name="Size"
      value={Math.round(zoom * 100)}
      range={{ min: ZOOM_RANGE.min * 100, max: ZOOM_RANGE.max * 100, step: ZOOM_RANGE.step * 100 }}
      onChange={(percent) => tabZoom.set(percent / 100)}
      less={<ZoomOut className="size-4" aria-hidden />}
      more={<ZoomIn className="size-4" aria-hidden />}
      lessLabel="Smaller tab"
      moreLabel="Bigger tab"
    />
  );
}

interface StepperProps {
  name: string;
  /** A percentage. */
  value: number;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
  less: ReactNode;
  more: ReactNode;
  lessLabel: string;
  moreLabel: string;
}

function Stepper({ name, value, range, onChange, less, more, lessLabel, moreLabel }: StepperProps) {
  const step = (by: number) => onChange(Math.min(range.max, Math.max(range.min, value + by)));
  const button = 'flex h-11 w-9 items-center justify-center disabled:opacity-30';
  return (
    <div role="group" aria-label={name} className="flex items-center rounded-xl bg-white pl-3 text-stone-700 ring-1 ring-stone-300">
      <span className="text-sm" aria-hidden>{name}</span>
      <button type="button" className={button} aria-label={lessLabel} title={lessLabel} disabled={value <= range.min} onClick={() => step(-range.step)}>{less}</button>
      <span className="w-10 text-center text-sm tabular-nums">{value}%</span>
      <button type="button" className={button} aria-label={moreLabel} title={moreLabel} disabled={value >= range.max} onClick={() => step(range.step)}>{more}</button>
    </div>
  );
}

interface OptionsProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  at: string;
  /** Shown on the button. */
  summary: ReactNode;
  children: ReactNode;
}

function Options({ open, setOpen, at, summary, children }: OptionsProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Only the options close, and not a full-screen player with them.
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [open, setOpen]);
  return (
    <div ref={root} className="shrink-0">
      <button type="button" aria-expanded={open} aria-label="Options" title="Options" className={`${BUTTON} ${open ? ON : OFF} short:in-data-rail:flex-col short:in-data-rail:justify-center short:in-data-rail:gap-0.5 short:in-data-rail:px-1 short:in-data-rail:py-1.5`} onClick={() => setOpen(!open)}>
        <SlidersHorizontal className="size-4" aria-hidden />
        {summary}
      </button>
      {open && (
        <div role="group" aria-label="More options" className={`${at} z-40 flex flex-wrap items-center gap-2 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-4 shadow-xl`}>
          {children}
        </div>
      )}
    </div>
  );
}
