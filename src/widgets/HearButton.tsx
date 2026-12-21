'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { currentOwner, onOwnerChange, playTex, stopAll } from './synth';

const base = 'min-h-11 rounded-md border px-3 py-2 text-sm disabled:opacity-50';

/**
 * A small button that plays a snippet of alphaTex through the shared player.
 * With `loop`, it is a toggle: press to start looping, press again to stop.
 */
export function HearButton({ tex, label = 'Hear it', loop }: { tex: string; label?: string; loop?: boolean }) {
  return loop ? <LoopToggle tex={tex} label={label} /> : <PlayOnce tex={tex} label={label} />;
}

function PlayOnce({ tex, label }: { tex: string; label: string }) {
  const [loading, setLoading] = useState(false);
  return (
    <button
      data-interactive
      type="button"
      className={`${base} border-stone-300 hover:bg-stone-100`}
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          await playTex(tex);
        } finally {
          setLoading(false);
        }
      }}
    >
      {loading ? 'Loading…' : `▶ ${label}`}
    </button>
  );
}

function LoopToggle({ tex, label }: { tex: string; label: string }) {
  // A stable identity for this button: it shows as pressed while it owns the shared player.
  const [me] = useState(() => ({}));
  const pressed = useSyncExternalStore(onOwnerChange, () => currentOwner() === me, () => false);
  const [loading, setLoading] = useState(false);

  // Don't leave a loop playing after its button has gone (e.g. the page changed).
  useEffect(() => () => {
    if (currentOwner() === me) void stopAll();
  }, [me]);

  return (
    <button
      data-interactive
      type="button"
      aria-pressed={pressed}
      className={`${base} ${pressed ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-stone-300 hover:bg-stone-100'}`}
      onClick={async () => {
        if (pressed) return stopAll();
        setLoading(true);
        try {
          await playTex(tex, { loop: true, owner: me });
        } finally {
          setLoading(false);
        }
      }}
    >
      {pressed ? (loading ? 'Loading…' : `■ ${label}`) : `▶ ${label}`}
    </button>
  );
}
