'use client';
import { Mic, Minus, Plus, Settings2, ZoomIn, ZoomOut } from 'lucide-react';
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
  listening: boolean;
  /** Missing when there's nothing to grade. */
  onListen?: () => void;
  onSoundCheck: () => void;
  toggles: { label: string; on: boolean; set: (on: boolean) => void }[];
}

const BUTTON = 'flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm whitespace-nowrap ring-1';
const ON = 'bg-amber-50 text-amber-900 ring-amber-600';
const OFF = 'bg-white text-stone-700 ring-stone-300 hover:bg-stone-100';

/** A tab player's controls on a lesson card. What's changed most is in the bar; the rest is under Options. */
export function CardTabControls({ ready, playing, onPlayPause, onRestart, speed, onSpeed, listening, onListen, onSoundCheck, toggles }: Props) {
  const zoom = tabZoom.use();
  return (
    <>
      <button type="button" className="min-h-11 min-w-20 rounded-full bg-amber-500 px-5 font-semibold whitespace-nowrap text-stone-950 transition hover:bg-amber-400 disabled:opacity-50" disabled={!ready} onClick={onPlayPause}>
        {!ready ? 'Loading…' : playing ? 'Pause' : 'Play'}
      </button>
      <Stepper name="Speed" value={speed} range={SPEED_RANGE} onChange={onSpeed} less={<Minus className="size-4" aria-hidden />} more={<Plus className="size-4" aria-hidden />} lessLabel="Slower" moreLabel="Faster" />
      <div className="max-lg:hidden">
        <ZoomStepper zoom={zoom} />
      </div>
      {onListen && (
        <button type="button" className={`${BUTTON} ${listening ? ON : OFF}`} aria-pressed={listening} disabled={!ready} title="Mute the tab and listen to you play it" onClick={onListen}>
          <Mic className="size-4" aria-hidden />
          Listen
        </button>
      )}
      <Options>
        <div className="lg:hidden">
          <ZoomStepper zoom={zoom} />
        </div>
        {toggles.map((t) => (
          <button key={t.label} type="button" aria-pressed={t.on} className={`${BUTTON} ${t.on ? ON : OFF}`} onClick={() => t.set(!t.on)}>
            {t.label}
          </button>
        ))}
        <button type="button" className={`${BUTTON} ${OFF}`} disabled={!ready} onClick={onRestart}>
          Back to the start
        </button>
        {listening && (
          <button type="button" className={`${BUTTON} ${OFF}`} onClick={onSoundCheck}>
            Sound check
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
    <div role="group" aria-label={name} className="flex items-center rounded-xl bg-white text-stone-700 ring-1 ring-stone-300">
      <button type="button" className={button} aria-label={lessLabel} title={lessLabel} disabled={value <= range.min} onClick={() => step(-range.step)}>{less}</button>
      <span className="w-10 text-center text-sm tabular-nums">{value}%</span>
      <button type="button" className={button} aria-label={moreLabel} title={moreLabel} disabled={value >= range.max} onClick={() => step(range.step)}>{more}</button>
    </div>
  );
}

function Options({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={root}>
      <button type="button" aria-expanded={open} aria-label="Options" title="Options" className={`${BUTTON} ${open ? ON : OFF}`} onClick={() => setOpen(!open)}>
        <Settings2 className="size-4" aria-hidden />
        <span className="max-xl:hidden">Options</span>
      </button>
      {open && (
        <div role="group" aria-label="More options" className="fixed inset-x-4 bottom-20 z-40 flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl sm:right-auto sm:left-6 sm:max-w-xl max-sm:portrait:bottom-32 short:bottom-14">
          {children}
        </div>
      )}
    </div>
  );
}
