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

/**
 * Plays a snippet of alphaTex through one hidden, shared player. Used by
 * chord diagrams, strum patterns and ear quizzes. Call it from a click handler.
 */
export async function playTex(tex: string, opts: { loop?: boolean } = {}): Promise<void> {
  const api = await sharedApi();
  api.stop();
  const midiReady = nextEvent(api.midiLoaded);
  api.tex(tex);
  await midiReady;
  if (!api.isReadyForPlayback) await nextEvent(api.playerReady);
  api.isLooping = opts.loop ?? false;
  api.play();
}

export async function stopAll(): Promise<void> {
  if (!shared) return;
  (await shared).stop();
}
