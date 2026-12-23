'use client';
import type { AlphaTabApi } from './alphatab';

/** An empty bar to count in on, placed in the tab. Distances are pixels from the top left of the player's element. */
export interface CountInBar {
  /** Where the bar ends, and the tab to be played begins. */
  endX: number;
  /** How many beats the bar has. */
  beats: number;
  /** The staves it's drawn on: tab, with standard notation above it if that's shown. */
  staves: { y: number; h: number; lines: number }[];
}

/** A click of the count-in. */
export interface CountInClick {
  /** Which beat of the bar it is, from 0. */
  beat: number;
  /** How long until the next one. */
  ms: number;
}

/** Where a count-in goes for playing from `tick`: just before the beat there, or before its whole bar if that's where it starts. */
export function countInBar(api: AlphaTabApi, tick: number): CountInBar | null {
  const beat = api.tickCache?.findBeat(new Set(api.tracks.map((t) => t.index)), tick)?.beat;
  const bounds = beat && api.renderer.boundsLookup?.findBeat(beat);
  if (!bounds) return null;
  const { bar } = beat.voice;
  const drawn = bounds.barBounds.masterBarBounds;
  return {
    endX: beat.index === 0 ? drawn.visualBounds.x : bounds.visualBounds.x,
    beats: bar.masterBar.timeSignatureNumerator,
    staves: drawn.bars.map(({ visualBounds: { y, h } }, i) => ({ y, h, lines: i === drawn.bars.length - 1 ? bar.staff.tuning.length : 5 })),
  };
}

interface CountInListener {
  onStart(bar: CountInBar | null): void;
  onClick(click: CountInClick): void;
  onEnd(): void;
}

/** Reports a player's count-ins, which alphaTab has no events for. Returns a function that stops. */
export function watchCountIn(api: AlphaTabApi, listener: CountInListener): () => void {
  let countingIn = false;
  const unsubscribe = [
    api.playerStateChanged.on((e) => {
      // alphaTab says it's playing twice: when the count-in starts, and again when it gives way to the tab.
      const starting = e.state === 1 && !countingIn && api.countInVolume > 0;
      if (countingIn && !starting) listener.onEnd();
      countingIn = starting;
      if (starting) listener.onStart(countInBar(api, api.tickPosition));
    }),
    api.midiEventsPlayed.on((e) => {
      if (!countingIn) return;
      // Latest first.
      for (const event of e.events) {
        if (!('metronomeNumerator' in event && 'metronomeDurationInMilliseconds' in event)) continue;
        listener.onClick({ beat: Number(event.metronomeNumerator), ms: Number(event.metronomeDurationInMilliseconds) / api.playbackSpeed });
        return;
      }
    }),
  ];
  return () => {
    for (const off of unsubscribe) off();
  };
}
