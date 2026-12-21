'use client';
import { useEffect, useState } from 'react';
import { currentOwner, playTex, stopAll, useSharedPlayer, type SharedPlayer } from './synth';

const base = 'min-h-11 rounded-md border px-3 py-2 text-sm disabled:opacity-50';

interface Props {
  tex: string;
  label?: string;
  loop?: boolean;
  /** The widget's player, from `useSharedPlayer`, when the widget highlights what this button plays. */
  player?: SharedPlayer;
}

/**
 * A small button that plays a snippet of alphaTex through the shared player.
 * With `loop`, it is a toggle: press to start looping, press again to stop.
 */
export function HearButton({ tex, label = 'Hear it', loop, player }: Props) {
  const own = useSharedPlayer();
  const used = player ?? own;
  return loop ? <LoopToggle tex={tex} label={label} player={used} /> : <PlayOnce tex={tex} label={label} player={used} />;
}

function PlayOnce({ tex, label, player }: { tex: string; label: string; player: SharedPlayer }) {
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
          await playTex(tex, { owner: player.owner });
        } finally {
          setLoading(false);
        }
      }}
    >
      {loading ? 'Loading…' : `▶ ${label}`}
    </button>
  );
}

function LoopToggle({ tex, label, player }: { tex: string; label: string; player: SharedPlayer }) {
  const { owner, owns: pressed } = player;
  const [loading, setLoading] = useState(false);

  // Don't leave a loop playing after its button has gone (e.g. the page changed).
  useEffect(() => () => {
    if (currentOwner() === owner) void stopAll();
  }, [owner]);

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
          await playTex(tex, { loop: true, owner });
        } finally {
          setLoading(false);
        }
      }}
    >
      {pressed ? (loading ? 'Loading…' : `■ ${label}`) : `▶ ${label}`}
    </button>
  );
}
