import type { AlphaTabApi } from './alphatab';
import { countInTicks, endTick } from './count-in';
import { TICKS_PER_QUARTER, timeSpacing } from './time-spacing';

/** Where the cursor is held while the tab scrolls past it, as a share of the width: most of the view is notes still to come. */
const CURSOR_AT = 0.3;
/** The most the cursor's speed is adjusted to stay with the sound: too little to see. */
const MAX_ADJUSTMENT = 0.02;
/** Further out than this isn't drift: the sound stalled, or playing moved to another place. */
const LOST_MS = 250;

/**
 * Says where in the music the cursor is at any moment, moving at a constant
 * speed. alphaTab reports its position in steps of about a tenth of a second,
 * a little early or late; following those directly would make the cursor judder.
 */
export class CursorClock {
  private tick = 0;
  private at = 0;
  private ticksPerMs = 0;
  private adjustment = 0;
  /** How far ahead of the sound the reports are, or null before the first one. */
  private lead: number | null = null;

  /** Puts the cursor at a tick, where it waits for the sound to start. */
  place(tick: number): void {
    this.tick = tick;
    this.ticksPerMs = 0;
    this.adjustment = 0;
    this.lead = null;
  }

  /** Takes in a report that playing has reached `tick`, at a speed in quarter notes a minute. */
  report(tick: number, tempo: number, now: number): void {
    const cursor = this.now(now);
    this.ticksPerMs = (tempo * TICKS_PER_QUARTER) / 60_000;
    this.at = now;
    // alphaTab reports sound as it hands it over, so the first piece is only now starting to be heard.
    this.lead ??= Math.max(0, tick - cursor);
    const error = tick - this.lead - cursor;
    if (Math.abs(error) > LOST_MS * this.ticksPerMs) {
      this.tick = tick;
      this.lead = 0;
      this.adjustment = 0;
      return;
    }
    this.tick = cursor;
    this.adjustment = Math.min(MAX_ADJUSTMENT, Math.max(-MAX_ADJUSTMENT, error / (1000 * this.ticksPerMs)));
  }

  now(now: number): number {
    return this.tick + (now - this.at) * this.ticksPerMs * (1 + this.adjustment);
  }
}

/** Where the music is drawn. `spaceByTime` puts it all along a straight line, so a steady beat makes a steady cursor. */
export interface CursorPath {
  /** Pixels from the left of the player's element to where the count-in's first beat goes. */
  x0: number;
  pxPerTick: number;
  /** Where the count-in bar ends and the first bar of the exercise begins. */
  musicX: number;
  /** Where the exercise ends, and the first bar is shown again for looping. */
  endX: number;
  /** How wide that repeat of the first bar is. */
  previewWidth: number;
  /** The top and height of the staves the cursor crosses. */
  y: number;
  h: number;
}

export function cursorPath(api: AlphaTabApi): CursorPath | null {
  const bars = api.renderer.boundsLookup?.staffSystems.at(0)?.bars;
  const first = bars?.at(1);
  const preview = bars?.at(-1);
  if (!first || !preview || !api.score) return null;
  const { scale } = api.settings.display;
  const { perTick, afterBarline } = timeSpacing(api.score);
  const pxPerTick = perTick * scale;
  const { x, y, h } = first.visualBounds;
  return { x0: x + afterBarline * scale - countInTicks(api.score) * pxPerTick, pxPerTick, musicX: x, endX: preview.visualBounds.x, previewWidth: preview.visualBounds.w, y, h };
}

/** How much of the bar before is left in view when showing where the exercise starts. */
const PREVIEW_MARGIN = 14;

/**
 * How far to scroll the tab while it waits to be played from `tick`. On a phone
 * the count-in would fill the screen, so it's skipped until Play is pressed:
 * what's there to see is the exercise.
 */
export function restingScroll(path: CursorPath, tick: number, width: number): number {
  const cursorX = path.x0 + tick * path.pxPerTick;
  const barWidth = path.musicX - path.x0;
  if (cursorX < path.musicX && width < path.musicX + barWidth) return path.musicX - PREVIEW_MARGIN;
  return cursorX - width * CURSOR_AT;
}

interface CursorView {
  cursor: HTMLElement;
  scroller: HTMLElement;
  /** Null until the tab is drawn. */
  path(): CursorPath | null;
  /** Where to wait, when the player has stopped at `tick`. */
  restAt(tick: number): number;
  /** Called with where the cursor is each time it's drawn, in ticks, and whether it's moving. */
  onMove(tick: number, playing: boolean): void;
}

export interface RunningCursor {
  /** Puts the cursor where playing is about to start. */
  place(tick: number): void;
  /** Draws the cursor again, after the tab or where to wait has changed. */
  redraw(): void;
  stop(): void;
}

/**
 * Moves a cursor along the tab as it plays, and scrolls the tab past it.
 * Until the cursor reaches its place, and once the end of the tab is in view,
 * the cursor moves instead.
 */
export function runCursor(api: AlphaTabApi, view: CursorView): RunningCursor {
  const clock = new CursorClock();
  let frame = 0;
  const draw = (now = performance.now()) => {
    const path = view.path();
    if (!path) return;
    const tick = Math.min(clock.now(now), api.score ? endTick(api.score) : Infinity);
    const x = path.x0 + tick * path.pxPerTick;
    view.cursor.style.transform = `translateX(${x}px)`;
    const { clientWidth } = view.scroller;
    view.scroller.scrollLeft = api.playerState === 1 ? x - clientWidth * CURSOR_AT : restingScroll(path, tick, clientWidth);
    view.onMove(tick, api.playerState === 1);
  };
  // Uses the frame's own time, so each frame moves the cursor by the time since the last.
  const follow = (now: number) => {
    // Another player can take this one's audio, which stops it without an event.
    if (api.playerState !== 1) return;
    frame = requestAnimationFrame(follow);
    draw(now);
  };
  const place = (tick: number) => {
    clock.place(tick);
    draw();
  };
  const unsubscribe = [
    api.playerPositionChanged.on((e) => {
      if (api.playerState !== 1) place(view.restAt(e.currentTick));
      else if (e.isSeek) place(e.currentTick);
      else clock.report(e.currentTick, e.modifiedTempo, performance.now());
    }),
    api.playerStateChanged.on((e) => {
      cancelAnimationFrame(frame);
      if (e.state === 1) frame = requestAnimationFrame(follow);
      else place(clock.now(performance.now()));
    }),
  ];
  return {
    place,
    redraw: () => {
      if (api.playerState !== 1) clock.place(view.restAt(clock.now(performance.now())));
      draw();
    },
    stop: () => {
      cancelAnimationFrame(frame);
      for (const off of unsubscribe) off();
    },
  };
}
