'use client';
import { useEffect, useState } from 'react';

/** Everything that wants the screen kept on. */
const wanting = new Set<object>();
let lock: WakeLockSentinel | null = null;
let asking = false;

function update(): void {
  if (wanting.size === 0) {
    void lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (asking || (lock && !lock.released) || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
  asking = true;
  navigator.wakeLock.request('screen').then(
    (granted) => {
      asking = false;
      lock = granted;
      // Everyone may have finished while the browser was deciding.
      if (wanting.size === 0) update();
    },
    // Refused, such as in low power mode. The next tap asks again.
    () => {
      asking = false;
    },
  );
}

/** Browsers let the screen sleep again whenever the page is hidden, so this is asked for again on return. */
const ASK_AGAIN = ['visibilitychange', 'pointerdown'] as const;

/** Stops the screen dimming while someone plays guitar rather than touching it. Works in a browser tab too, not only an installed app. Returns a function to let it sleep. */
export function keepScreenAwake(): () => void {
  const me = {};
  if (wanting.size === 0) for (const type of ASK_AGAIN) document.addEventListener(type, update);
  wanting.add(me);
  update();
  return () => {
    if (!wanting.delete(me)) return;
    if (wanting.size === 0) for (const type of ASK_AGAIN) document.removeEventListener(type, update);
    update();
  };
}

/** Keeps the screen on while `on`. */
export function useScreenAwake(on: boolean): void {
  useEffect(() => (on ? keepScreenAwake() : undefined), [on]);
}

/** True until nobody has touched the page for `ms`, so a lesson left open doesn't drain the battery. */
export function useRecentlyTouched(ms: number): boolean {
  const [recent, setRecent] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const touched = () => {
      clearTimeout(timer);
      setRecent(true);
      timer = setTimeout(() => setRecent(false), ms);
    };
    touched();
    document.addEventListener('pointerdown', touched);
    document.addEventListener('keydown', touched);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerdown', touched);
      document.removeEventListener('keydown', touched);
    };
  }, [ms]);
  return recent;
}
