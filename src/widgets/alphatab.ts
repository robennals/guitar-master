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
  /** Don't set up audio yet: `playPause` (playback.ts) does, when Play is tapped. */
  audioLater?: boolean;
}

/** How big tab is drawn inline in a lesson. */
export const INLINE_SCALE = 0.95;

/**
 * How big full-screen tab starts out: as large as the screen allows while
 * keeping a couple of bars in view and leaving room for the controls, so it
 * reads from across a room.
 */
export function fullScreenScale(screenWidth: number, screenHeight: number): number {
  return Math.round(Math.min(2.6, Math.max(1.2, Math.min(screenWidth / 550, screenHeight / 240))) * 10) / 10;
}

/** alphaTab settings for a player, or for tab drawn on paper. */
export function playerSettings(at: AlphaTab, opts: PlayerOptions) {
  const playable = opts.playable ?? true;
  return {
    // Players record where each note is drawn, so listening mode can colour it.
    // Workers and audio worklets are loaded by URL, which the Next.js bundler doesn't
    // copy; the main-thread renderer and script-processor audio need no extra files.
    core: { fontDirectory: '/alphatab/font/', includeNoteBounds: playable, useWorkers: false, enableLazyLoading: playable },
    // Paper is tighter on space than the screen, so drop most of the blank margin around the tab.
    display: {
      // Tab that plays is one long line that scrolls past the cursor, so the next notes are always in view. Paper needs lines.
      layoutMode: playable && opts.showTab ? 'Horizontal' : 'Page',
      staveProfile: opts.notation ? 'ScoreTab' : 'Tab',
      scale: opts.scale ?? INLINE_SCALE,
      padding: playable ? [35, 35] : [10, 4],
    },
    // On paper, drop labels a beginner doesn't need: the tuning line and loudness marks.
    notation: {
      elements: new Map([
        [at.NotationElement.GuitarTuning, playable],
        [at.NotationElement.EffectDynamics, playable],
      ]),
    },
    player: {
      playerMode: playable && !opts.audioLater ? 'EnabledSynthesizer' : 'Disabled',
      outputMode: 'WebAudioScriptProcessor',
      enableCursor: opts.showTab,
      enableAnimatedBeatCursor: opts.showTab,
      enableElementHighlighting: opts.showTab,
      // `followCursor` scrolls instead: alphaTab's own scrolling jumps a bar at a time.
      scrollMode: 'Off',
    },
  } satisfies AlphaTabModule.json.SettingsJson;
}

/** Creates an alphaTab player on an element. It's silent until `giveSound` gives it a guitar. */
export async function createApi(element: HTMLElement, opts: PlayerOptions): Promise<AlphaTabApi> {
  const at = await loadAlphaTab();
  const api = new at.AlphaTabApi(element, playerSettings(at, opts));
  // For `watchCountIn`: report each metronome click, heard or not.
  api.midiEventsPlayedFilter = [at.midi.MidiEventType.AlphaTabMetronome];
  return api;
}

/** Where one note is drawn, in pixels from the top left of the player's element. */
export interface NoteBox {
  /** alphaTab's id for the note. */
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where every note is drawn. A note shows twice when standard notation is drawn above the tab. */
export function noteBoxes(api: AlphaTabApi): NoteBox[] {
  const boxes: NoteBox[] = [];
  for (const system of api.renderer.boundsLookup?.staffSystems ?? []) {
    for (const masterBar of system.bars) {
      for (const bar of masterBar.bars) {
        for (const beat of bar.beats) {
          for (const { note, noteHeadBounds: b } of beat.notes ?? []) boxes.push({ id: note.id, x: b.x, y: b.y, w: b.w, h: b.h });
        }
      }
    }
  }
  return boxes;
}
