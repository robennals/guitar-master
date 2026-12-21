'use client';
import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether an element fills the screen, and a setter to change it.
 *
 * The page is expected to style the element to cover the window while this is
 * on. On top of that, it asks the browser for real full screen (hiding the
 * address bar and tabs) where the browser allows it — iPhones don't, so there
 * the covering style is all you get — and keeps the screen from dimming, since
 * nobody touches it mid-song. Escape, or leaving the browser's full screen,
 * turns it off.
 */
export function useFullScreen(element: RefObject<HTMLElement | null>): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = element.current;
    if (!on || !el) return;

    el.requestFullscreen?.().catch(() => {});
    const onFullScreenChange = () => {
      if (!document.fullscreenElement) setOn(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOn(false);
    };
    document.addEventListener('fullscreenchange', onFullScreenChange);
    document.addEventListener('keydown', onKey);

    const pageScroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // The browser drops the wake lock whenever the tab is hidden, so take it again on return.
    let wakeLock: WakeLockSentinel | undefined;
    let released = false;
    const keepAwake = () => {
      if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then((lock) => {
        // Full screen may have closed while the request was pending.
        if (released) lock.release();
        else wakeLock = lock;
      }, () => {});
    };
    keepAwake();
    document.addEventListener('visibilitychange', keepAwake);

    return () => {
      document.removeEventListener('fullscreenchange', onFullScreenChange);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', keepAwake);
      document.body.style.overflow = pageScroll;
      released = true;
      wakeLock?.release().catch(() => {});
      if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    };
  }, [on, element]);

  return [on, setOn];
}
