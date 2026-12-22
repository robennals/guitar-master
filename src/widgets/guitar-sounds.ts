'use client';
import { z } from 'zod';
import type { AlphaTabApi } from './alphatab';
import { savedSetting } from './saved-setting';

/** The guitars tab can be played on. Each is a file in public/guitar-sounds; see docs/guitar-sounds.md. */
export const GUITAR_SOUNDS = [
  { id: 'steel', label: 'Acoustic (steel strings)' },
  { id: 'nylon', label: 'Classical (nylon strings)' },
  { id: 'clean', label: 'Electric, clean' },
  { id: 'jazz', label: 'Electric, warm' },
  { id: 'distorted', label: 'Electric, distorted' },
] as const;

export const GuitarSoundSchema = z.enum(GUITAR_SOUNDS.map((s) => s.id));
export type GuitarSound = z.infer<typeof GuitarSoundSchema>;

/** The learner's choice of guitar, for every player on the site. */
export const guitarSound = savedSetting<GuitarSound>('guitar-master:guitar-sound', GuitarSoundSchema, 'steel');

const downloads = new Map<GuitarSound, Promise<Uint8Array>>();

/** Downloads a guitar's recordings, once per page however many players use them. */
export function downloadSound(sound: GuitarSound): Promise<Uint8Array> {
  const started = downloads.get(sound);
  if (started) return started;
  const download = (async () => {
    const response = await fetch(`/guitar-sounds/${sound}.sf3`);
    if (!response.ok) throw new Error(`the guitar sound failed to load (${response.status})`);
    return new Uint8Array(await response.arrayBuffer());
  })();
  downloads.set(sound, download);
  // Let the next player try again.
  download.catch(() => downloads.delete(sound));
  return download;
}

/** The guitar each player has been given. */
const playerSounds = new WeakMap<AlphaTabApi, GuitarSound>();

/** Call when a player's audio is replaced, so `giveSound` gives it its guitar again. */
export function forgetSound(api: AlphaTabApi): void {
  playerSounds.delete(api);
}

/**
 * Gives a player a guitar, unless it has it already. If it was playing, it starts again from the top.
 *
 * Unpacking the recordings takes a moment and several megabytes per player, so do
 * this when a player is about to play, not for every player on the page.
 */
export function giveSound(api: AlphaTabApi, sound: GuitarSound, recordings: Uint8Array): void {
  if (playerSounds.get(api) === sound) return;
  const wasPlaying = api.playerState === 1;
  // Loading only pauses the player, and alphaTab can get stuck at the end of the count-in when resumed; stopping resets it.
  if (wasPlaying) api.stop();
  api.loadSoundFont(recordings, false);
  playerSounds.set(api, sound);
  if (wasPlaying) api.play();
}
