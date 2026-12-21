'use client';
import { useState } from 'react';
import { playTex } from './synth';

/** A small button that plays a snippet of alphaTex through the shared player. */
export function HearButton({ tex, label = 'Hear it', loop }: { tex: string; label?: string; loop?: boolean }) {
  const [loading, setLoading] = useState(false);
  return (
    <button
      data-interactive
      type="button"
      className="min-h-11 rounded-full bg-white px-4 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-200 transition hover:bg-amber-50 hover:text-amber-800 hover:ring-amber-300 disabled:opacity-50"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          await playTex(tex, { loop });
        } finally {
          setLoading(false);
        }
      }}
    >
      {loading ? 'Loading…' : `▶ ${label}`}
    </button>
  );
}
