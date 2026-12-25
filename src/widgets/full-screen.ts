'use client';
import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether an element fills the screen, and a setter to change it.
 *
 * The page is expected to style the element to cover the window while this is
 * on. On top of that, it asks the browser for real full screen (hiding the
 * address bar and tabs) where the browser allows it — iPhones don't, so there
 * the covering style is all you get. Escape, or leaving the browser's full
 * screen, turns it off.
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

    return () => {
      document.removeEventListener('fullscreenchange', onFullScreenChange);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = pageScroll;
      if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    };
  }, [on, element]);

  return [on, setOn];
}
