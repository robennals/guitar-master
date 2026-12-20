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
      className="min-h-11 rounded-md border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100 disabled:opacity-50"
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
