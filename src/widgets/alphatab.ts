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

/** Creates an alphaTab player on an element, with the font and soundfont served from /alphatab. */
export async function createApi(
  element: HTMLElement,
  opts: { showTab: boolean; /** False for printing: draw everything at once, with no player. */ playable?: boolean; scale?: number },
): Promise<AlphaTabApi> {
  const playable = opts.playable ?? true;
  const at = await loadAlphaTab();
  return new at.AlphaTabApi(element, {
    // Workers and audio worklets are loaded by URL, which the Next.js bundler doesn't
    // copy; the main-thread renderer and script-processor audio need no extra files.
    core: { fontDirectory: '/alphatab/font/', includeNoteBounds: false, useWorkers: false, enableLazyLoading: playable },
    // Paper is tighter on space than the screen, so drop most of the blank margin around the tab.
    display: { staveProfile: 'Tab', scale: opts.scale ?? 0.95, padding: playable ? [35, 35] : [10, 4] },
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
      scrollMode: 'Off',
    },
  });
}
