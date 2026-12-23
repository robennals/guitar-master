'use client';
import type { AlphaTabApi } from './alphatab';

/** Where the cursor is held while the tab scrolls past it, as a share of the width: most of the view is notes still to come. */
const CURSOR_AT = 0.3;

/**
 * Scrolls one-line tab steadily past the playback cursor while it plays.
 * Until the cursor reaches its place, and once the end of the tab is in view,
 * the cursor moves instead. During a count-in, it follows the count-in's cursor. Returns a function that stops following.
 */
export function followCursor(api: AlphaTabApi, scroller: HTMLElement): () => void {
  let frame = 0;
  const follow = () => {
    // Another player can take this one's audio, which stops it without an event.
    if (api.playerState !== 1) return;
    frame = requestAnimationFrame(follow);
    const cursor = scroller.querySelector('[data-count-cursor]') ?? scroller.querySelector('.at-cursor-beat');
    if (!cursor) return;
    const { left, width } = scroller.getBoundingClientRect();
    scroller.scrollLeft += cursor.getBoundingClientRect().left - left - width * CURSOR_AT;
  };
  const unsubscribe = api.playerStateChanged.on((e) => {
    cancelAnimationFrame(frame);
    if (e.state === 1) frame = requestAnimationFrame(follow);
  });
  return () => {
    cancelAnimationFrame(frame);
    unsubscribe();
  };
}
