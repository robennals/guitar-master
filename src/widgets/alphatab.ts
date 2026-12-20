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
export async function createApi(element: HTMLElement, opts: { showTab: boolean }): Promise<AlphaTabApi> {
  const at = await loadAlphaTab();
  return new at.AlphaTabApi(element, {
    // Workers and audio worklets are loaded by URL, which the Next.js bundler doesn't
    // copy; the main-thread renderer and script-processor audio need no extra files.
    core: { fontDirectory: '/alphatab/font/', includeNoteBounds: false, useWorkers: false },
    display: { staveProfile: 'Tab', scale: 0.95 },
    player: {
      playerMode: 'EnabledSynthesizer',
      outputMode: 'WebAudioScriptProcessor',
      soundFont: '/alphatab/soundfont/sonivox.sf2',
      enableCursor: opts.showTab,
      enableAnimatedBeatCursor: opts.showTab,
      enableElementHighlighting: opts.showTab,
      scrollMode: 'Off',
    },
  });
}
