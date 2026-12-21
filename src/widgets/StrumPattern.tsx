'use client';
import { parseChordSpec, strumToAlphaTex } from '@/music/chords';
import { HearButton } from './HearButton';
import { useSharedPlayer } from './synth';

interface Props {
  /** 8 slots (eighth notes) or 16 (sixteenths) of D, U or -, e.g. "D-DU-UDU". */
  pattern: string;
  /** Chord shape to strum, e.g. "320003" (default: E minor). */
  frets?: string;
  tempo?: number;
}

/** A strum pattern on a beat grid ("1 & 2 & …") with arrows, playable on loop; the slot being played lights up. */
export function StrumPattern({ pattern, frets = '022000', tempo = 80 }: Props) {
  const slots = pattern.split('');
  const counts = slots.length === 8 ? ['1', '&', '2', '&', '3', '&', '4', '&'] : ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
  const tex = strumToAlphaTex(pattern, parseChordSpec(frets), tempo);
  const player = useSharedPlayer();
  return (
    <figure className="my-6 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
      <div className="flex gap-1 overflow-x-auto font-mono" aria-label={`Strum pattern ${pattern}`}>
        {slots.map((s, i) => (
          <div
            key={i}
            data-sounding={player.sounding?.index === i || undefined}
            className={`flex w-9 flex-col items-center rounded py-1 ${player.sounding?.index === i ? 'bg-amber-200' : i % (slots.length / 4) === 0 ? 'bg-stone-100' : ''}`}
          >
            <span className="h-7 text-xl font-bold text-amber-700">{s === 'D' ? '↓' : s === 'U' ? '↑' : ''}</span>
            <span className="text-xs text-stone-500">{counts[i]}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <HearButton tex={tex} label="Hear it (loops)" loop player={player} />
        <span className="text-sm text-stone-500">{tempo} bpm</span>
      </div>
    </figure>
  );
}
