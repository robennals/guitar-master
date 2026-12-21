'use client';
import { createApi, type AlphaTabApi } from './alphatab';

let shared: Promise<AlphaTabApi> | undefined;

function sharedApi(): Promise<AlphaTabApi> {
  shared ??= (async () => {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:200px;overflow:hidden;';
    document.body.appendChild(host);
    return createApi(host, { showTab: false });
  })();
  return shared;
}

/** Resolves the next time an alphaTab event fires. */
export function nextEvent(emitter: { on(fn: () => void): () => void }): Promise<void> {
  return new Promise((resolve) => {
    // alphaTab fires some events (like playerReady) immediately if they already happened.
    let fired = false;
    let unsubscribe: (() => void) | undefined;
    unsubscribe = emitter.on(() => {
      fired = true;
      unsubscribe?.();
      resolve();
    });
    if (fired) unsubscribe();
  });
}

/** Whoever last started the shared player (null once stopped), so a toggle button can tell when it lost the player. */
let owner: object | null = null;
const ownerListeners = new Set<(owner: object | null) => void>();

function setOwner(next: object | null): void {
  owner = next;
  for (const listener of ownerListeners) listener(next);
}

export function currentOwner(): object | null {
  return owner;
}

/** Calls `listener` whenever something starts or stops the shared player. Returns an unsubscribe function. */
export function onOwnerChange(listener: (owner: object | null) => void): () => void {
  ownerListeners.add(listener);
  return () => {
    ownerListeners.delete(listener);
  };
}

/**
 * Plays a snippet of alphaTex through one hidden, shared player. Used by
 * chord diagrams, strum patterns and ear quizzes. Call it from a click handler.
 * Pass `owner` to be able to tell, via `onOwnerChange`, when this playback is replaced or stopped.
 */
export async function playTex(tex: string, opts: { loop?: boolean; owner?: object } = {}): Promise<void> {
  const me = opts.owner ?? {};
  setOwner(me);
  try {
    const api = await sharedApi();
    api.stop();
    const midiReady = nextEvent(api.midiLoaded);
    api.tex(tex);
    await midiReady;
    if (!api.isReadyForPlayback) await nextEvent(api.playerReady);
    // Stopped, or replaced by another snippet, while the sound was loading.
    if (owner !== me) return;
    api.isLooping = opts.loop ?? false;
    api.play();
  } catch (e) {
    if (owner === me) setOwner(null);
    throw e;
  }
}

export async function stopAll(): Promise<void> {
  setOwner(null);
  if (!shared) return;
  (await shared).stop();
}
