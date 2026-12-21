'use client';
import type * as AlphaTabModule from '@coderline/alphatab';

export type AlphaTab = typeof AlphaTabModule;
export type AlphaTabApi = AlphaTabModule.AlphaTabApi;

let loading: Promise<AlphaTab> | undefined;

/** alphaTab is large and browser-only, so it's loaded on first use. */
export function loadAlphaTab(): Promise<AlphaTab> {
  loading ??= import('@coderline/alphatab');
  return loading;
}

export interface PlayerOptions {
  showTab: boolean;
  /** False for printing: draw everything at once, with no player. */
  playable?: boolean;
  scale?: number;
  /** Draw standard notation above the tab. */
  notation?: boolean;
  /** The element to scroll so the cursor stays in view while playing. */
  scrollElement?: HTMLElement;
}

/** How big tab is drawn inline in a lesson. */
export const INLINE_SCALE = 0.95;

/**
 * How big full-screen tab starts out: as large as the screen allows while
 * keeping a couple of bars to a line, so it reads from across a room.
 */
export function fullScreenScale(screenWidth: number): number {
  return Math.round(Math.min(2.6, Math.max(1.2, screenWidth / 550)) * 10) / 10;
}

/** alphaTab settings for a player, or for tab drawn on paper. */
export function playerSettings(at: AlphaTab, opts: PlayerOptions) {
  const playable = opts.playable ?? true;
  return {
    // Workers and audio worklets are loaded by URL, which the Next.js bundler doesn't
    // copy; the main-thread renderer and script-processor audio need no extra files.
    core: { fontDirectory: '/alphatab/font/', includeNoteBounds: false, useWorkers: false, enableLazyLoading: playable },
    // Paper is tighter on space than the screen, so drop most of the blank margin around the tab.
    display: { staveProfile: opts.notation ? 'ScoreTab' : 'Tab', scale: opts.scale ?? INLINE_SCALE, padding: playable ? [35, 35] : [10, 4] },
    // On paper, drop labels a beginner doesn't need: the tuning line and loudness marks.
    notation: {
      elements: new Map([
        [at.NotationElement.GuitarTuning, playable],
        [at.NotationElement.EffectDynamics, playable],
      ]),
    },
    player: {
      playerMode: playable ? 'EnabledSynthesizer' : 'Disabled',
      outputMode: 'WebAudioScriptProcessor',
      soundFont: '/alphatab/soundfont/sonivox.sf2',
      enableCursor: opts.showTab,
      enableAnimatedBeatCursor: opts.showTab,
      enableElementHighlighting: opts.showTab,
      // Only scrolls once the cursor leaves the element, so a player whose element never overflows stays put.
      ...(opts.scrollElement ? { scrollMode: 'OffScreen', scrollElement: opts.scrollElement } : { scrollMode: 'Off' }),
    },
  } satisfies AlphaTabModule.json.SettingsJson;
}

/** Creates an alphaTab player on an element, with the font and soundfont served from /alphatab. */
export async function createApi(element: HTMLElement, opts: PlayerOptions): Promise<AlphaTabApi> {
  const at = await loadAlphaTab();
  return new at.AlphaTabApi(element, playerSettings(at, opts));
}
