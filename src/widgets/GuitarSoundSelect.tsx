'use client';
import { GUITAR_SOUNDS, GuitarSoundSchema, guitarSound } from './guitar-sounds';

/** Chooses the guitar that every player on the site uses. */
export function GuitarSoundSelect({ className }: { className: string }) {
  const sound = guitarSound.use();
  return (
    <label className="flex items-center gap-2 text-sm text-stone-700">
      Guitar
      <select value={sound} onChange={(e) => guitarSound.set(GuitarSoundSchema.parse(e.target.value))} className={className}>
        {GUITAR_SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
    </label>
  );
}
