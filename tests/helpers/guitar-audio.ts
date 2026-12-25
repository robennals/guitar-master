import { seededRng } from '@/music/ear';
import { midiToFreq } from '@/music/pitch';

export const RATE = 48000;

/**
 * A plucked-string-like tone: overtones falling off as 1/n, a weak
 * fundamental on low notes (as on a real guitar), random phases, and a
 * little background noise. `bassCut` is the frequency below which the
 * microphone hears less and less, as a phone's does.
 */
export function guitar(midis: number[], { length = 8192, noise = 0.002, cents = 0, seed = 1, volume = 1, bassCut = 0 } = {}): Float32Array {
  const rng = seededRng(seed);
  const out = new Float32Array(length);
  for (const midi of midis) {
    const f0 = midiToFreq(midi) * 2 ** (cents / 1200);
    for (let h = 1; h <= 8; h++) {
      const f = f0 * h;
      if (f > RATE / 2) break;
      const amp = (volume * (h === 1 && midi < 52 ? 0.4 : 1) * Math.min(1, (f / bassCut) ** 2)) / h;
      const phase = rng() * 2 * Math.PI;
      for (let i = 0; i < length; i++) out[i] += 0.05 * amp * Math.sin((2 * Math.PI * f * i) / RATE + phase);
    }
  }
  for (let i = 0; i < length; i++) out[i] += noise * (rng() * 2 - 1);
  return out;
}
