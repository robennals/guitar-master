'use client';
import type * as AlphaTabModule from '@coderline/alphatab';
import { addClicks, blankCountInBar, withCountInBar } from './count-in';
import { markLoopPreview, withLoopPreview } from './loop-preview';
import { spaceByTime } from './time-spacing';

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
  /** Draw loudness marks. See `changesLoudness`. */
  loudness?: boolean;
  /** Don't set up audio yet: `playPause` (playback.ts) does, when Play is tapped. */
  audioLater?: boolean;
}

/** The same size as the fret numbers. */
const CHORD_NAME_SIZE = 14;
const PHONE_SCALE = 1.25;

/** How big tab is drawn before the space for it has been measured. */
export const FIRST_SCALE = 1;

/** How big tab is drawn on a page, among other things: enough to read while playing. */
export function inlineScale(width: number): number {
  if (width < 500) return PHONE_SCALE;
  return Math.min(1.4, Math.max(1, width / 550));
}

/**
 * How big full-screen tab is: as large as the space for it allows while keeping
 * a couple of bars in view, so it reads from across a room, but never too tall
 * to see all at once. `tabHeight` is its height before scaling, once that's known.
 */
export function fullScreenScale(width: number, height: number, tabHeight: number | null): number {
  const widest = Math.min(2.6, Math.max(1.2, width / 550));
  return tabHeight === null ? widest : Math.max(0.6, Math.min(widest, height / tabHeight));
}

/**
 * How big tab is drawn on a lesson card: enough to read from a guitar's
 * length away, but no bigger, so that more of what's coming is in view.
 */
export function cardScale(width: number, height: number): number {
  // On a phone held upright, fitting as much in as on a wider screen would make the numbers too small to read.
  if (width < 500) return PHONE_SCALE;
  return Math.round(Math.min(1.4, Math.max(0.8, Math.min(width / 550, height / 195))) * 100) / 100;
}

/** Whether a piece of tab sets how loud its notes are (`dy`). Without that, alphaTab marks every piece *f*. */
export function changesLoudness(tex: string): boolean {
  return /\bdy\b/.test(tex);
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
      scale: opts.scale ?? FIRST_SCALE,
      // Left, top, right, bottom. On a phone held sideways every bit of height counts; the top leaves room for "Back to the start".
      padding: playable ? [35, 20, 35, 8] : [10, 4],
      // A note twice as long is drawn twice as wide, to go with `spaceByTime`. Paper keeps alphaTab's tighter default.
      spacingRatio: playable ? 2 : Math.SQRT2,
      // Room between a chord name and the strings.
      effectBandPaddingBottom: 8,
    },
    // Drop labels a beginner doesn't need: the tuning line on paper, a loudness mark when everything is equally loud, and
    // "LetRing", which lessons say in words.
    notation: {
      elements: new Map([
        [at.NotationElement.GuitarTuning, playable],
        // The player shows its speed, and the count-in covers this.
        [at.NotationElement.EffectTempo, !playable],
        [at.NotationElement.EffectDynamics, opts.loudness ?? false],
        [at.NotationElement.EffectLetRing, false],
      ]),
    },
    player: {
      playerMode: playable && !opts.audioLater ? 'EnabledSynthesizer' : 'Disabled',
      outputMode: 'WebAudioScriptProcessor',
      enableCursor: opts.showTab,
      enableAnimatedBeatCursor: opts.showTab,
      enableElementHighlighting: opts.showTab,
      // `runCursor` scrolls instead: alphaTab's own scrolling jumps a bar at a time.
      scrollMode: 'Off',
    },
  } satisfies AlphaTabModule.json.SettingsJson;
}

/** Creates an alphaTab player on an element. It's silent until `giveSound` gives it a guitar. */
export async function createApi(element: HTMLElement, opts: PlayerOptions): Promise<AlphaTabApi> {
  const at = await loadAlphaTab();
  const api = new at.AlphaTabApi(element, playerSettings(at, opts));
  // Chord names are what most people read first, so they stand out from alphaTab's other labels.
  api.settings.display.resources.elementFonts.set(at.NotationElement.EffectChordNames, new at.model.Font('Inter, Arial, sans-serif', CHORD_NAME_SIZE, at.model.FontStyle.Plain, at.model.FontWeight.Bold));
  return api;
}

/** Loads tab into a player that shows it, with an empty bar in front to count in on, and the first bar again at the end for looping. */
export async function loadTab(api: AlphaTabApi, tex: string): Promise<void> {
  const at = await loadAlphaTab();
  api.scoreLoaded.on((score) => {
    markLoopPreview(at, score);
    blankCountInBar(at, score, api.settings);
    spaceByTime(score);
  });
  api.midiLoad.on((midi) => {
    if (api.score) addClicks(at, midi, api.score);
  });
  api.tex(withCountInBar(withLoopPreview(tex)));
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
