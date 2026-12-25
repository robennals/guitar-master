import type { AlphaTabApi } from './alphatab';

const CHECK_MS = 500;
/** Checks in a row without progress before calling it stuck: long enough for a slow phone to get going. */
const CHECKS = 4;

interface StallHandlers {
  /** Called at each check that finds no progress, to try to wake the audio. */
  wake(): void;
  /** Called at each check that finds the music moving. */
  onMoving(): void;
  /** Called once when it's stuck. `clockMoved` says whether the browser's audio clock was running all the same. */
  onStall(clockMoved: boolean): void;
}

/** The audio a player plays through, if it has any. */
export function audioContextOf(api: AlphaTabApi): AudioContext | undefined {
  const output = api.player?.output;
  return output && 'context' in output && output.context instanceof AudioContext ? output.context : undefined;
}

/**
 * Notices a player that says it's playing while the music stands still.
 * alphaTab only moves on when the browser asks it for more sound, and iOS can
 * stop asking while still calling the audio "running". Returns a function that stops watching.
 */
export function watchForStall(api: AlphaTabApi, { wake, onMoving, onStall }: StallHandlers): () => void {
  let moved = false;
  let lastTick: number | null = null;
  let stillChecks = 0;
  let clockBefore = 0;
  const off = api.playerPositionChanged.on((e) => {
    // Subscribing reports where it already is, which isn't progress.
    if (!e.isSeek && lastTick !== null && e.currentTick !== lastTick) moved = true;
    lastTick = e.currentTick;
  });
  const timer = setInterval(() => {
    // A hidden page's timers and audio are both held back, so standing still there means nothing.
    if (api.playerState !== 1 || document.visibilityState === 'hidden') {
      stillChecks = 0;
    } else if (moved) {
      stillChecks = 0;
      onMoving();
    } else {
      const clock = audioContextOf(api)?.currentTime ?? 0;
      if (stillChecks === 0) clockBefore = clock;
      stillChecks++;
      if (stillChecks < CHECKS) {
        wake();
      } else {
        stillChecks = 0;
        onStall(clock > clockBefore);
      }
    }
    moved = false;
  }, CHECK_MS);
  return () => {
    clearInterval(timer);
    off();
  };
}
