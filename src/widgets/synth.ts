'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createApi, loadAlphaTab, type AlphaTabApi } from './alphatab';
import { countPlay, reportAudioFault } from './audio-faults';
import { downloadSound, giveSound, guitarSound } from './guitar-sounds';
import { playInSilentMode, resetAudioSession, takeAudio, whenMicrophoneChanges } from './phone-audio';
import { watchForStall } from './stall-watch';

let shared: Promise<AlphaTabApi> | undefined;
let audio: AudioContext | undefined;

/**
 * Makes or wakes the shared player's audio. Call it while handling a tap,
 * before anything that waits: iPhones keep audio silent if it's started later,
 * as alphaTab's own would be on the first tap, once it had downloaded.
 */
function startAudio(): AudioContext {
  takeAudio(letGo);
  playInSilentMode();
  if (audio?.state === 'closed') audio = undefined;
  audio ??= new AudioContext();
  if (audio.state !== 'running') void audio.resume().catch(() => {});
  return audio;
}

/** Stops, and closes the audio. The next snippet makes its own. */
function letGo(): void {
  if (!audio) return;
  void stopAll();
  void audio.close().catch(() => {});
  audio = undefined;
}

whenMicrophoneChanges(letGo);

/** Has a player use audio we started, in place of its own. */
function replaceAudio(api: AlphaTabApi, context: AudioContext): void {
  const output = api.player?.output;
  if (!output || !('context' in output) || output.context === context) return;
  if (output.context instanceof AudioContext && output.context.state !== 'closed') void output.context.close();
  output.context = context;
}

function sharedApi(): Promise<AlphaTabApi> {
  shared ??= (async () => {
    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:200px;overflow:hidden;';
    document.body.appendChild(host);
    const { synth } = await loadAlphaTab();
    const api = await createApi(host, { showTab: false });
    api.playerPositionChanged.on((e) => {
      if (api.score && api.playerState === synth.PlayerState.Playing) update(owner, beatAt(api.score, e.currentTick));
    });
    api.playerStateChanged.on((e) => {
      if (e.state !== synth.PlayerState.Playing) update(owner, null);
    });
    watchForStall(api, {
      wake: () => void audio?.resume().catch(() => {}),
      onMoving: () => {},
      onStall: (clockMoved) => {
        reportAudioFault('stalled', 'snippet', { context: audio, detail: clockMoved ? 'clock-moving' : 'clock-stopped' });
        letGo();
        resetAudioSession();
      },
    });
    // Choosing another guitar changes what's playing now; otherwise the next snippet picks it up.
    guitarSound.subscribe(async () => {
      const sound = guitarSound.get();
      // If it can't be downloaded, keep the old guitar; the next snippet tries again.
      const recordings = await downloadSound(sound).catch(() => null);
      if (recordings && sound === guitarSound.get() && api.playerState === synth.PlayerState.Playing) giveSound(api, sound, recordings);
    });
    return api;
  })();
  return shared;
}

/** Resolves the next time an alphaTab event fires. Rejects if that takes longer than `timeoutMs`. */
export function nextEvent(emitter: { on(fn: () => void): () => void }, timeoutMs?: number): Promise<void> {
  return new Promise((resolve, reject) => {
    // alphaTab fires some events (like playerReady) immediately if they already happened.
    let fired = false;
    let unsubscribe: (() => void) | undefined;
    const timer = timeoutMs === undefined ? undefined : setTimeout(() => {
      unsubscribe?.();
      reject(new Error(`the player wasn’t ready after ${timeoutMs / 1000} seconds`));
    }, timeoutMs);
    unsubscribe = emitter.on(() => {
      fired = true;
      clearTimeout(timer);
      unsubscribe?.();
      resolve();
    });
    if (fired) unsubscribe();
  });
}

/** One beat of a snippet as it sounds: its position in the snippet (0 = first), and the strings it plays (0 = low E, as in ChordSpec). */
export interface SoundingBeat {
  index: number;
  strings: number[];
}

/** The parts of an alphaTab score needed to tell which beat is sounding. */
interface ScoreTiming {
  tracks: { staves: { bars: { voices: { beats: BeatTiming[] }[] }[] }[] }[];
}
interface BeatTiming {
  absolutePlaybackStart: number;
  playbackDuration: number;
  /** alphaTab numbers strings from 1 = the lowest. */
  notes: { string: number }[];
}

/** The beat of a one-voice snippet that is sounding at `tick`, or null between or after its beats. */
export function beatAt(score: ScoreTiming, tick: number): SoundingBeat | null {
  let index = 0;
  for (const bar of score.tracks[0]?.staves[0]?.bars ?? []) {
    for (const beat of bar.voices[0]?.beats ?? []) {
      if (tick >= beat.absolutePlaybackStart && tick < beat.absolutePlaybackStart + beat.playbackDuration) {
        return { index, strings: beat.notes.map((n) => n.string - 1) };
      }
      index++;
    }
  }
  return null;
}

/**
 * Who last started the shared player (null once stopped) and which beat is sounding,
 * so a widget can show it's the one playing and highlight what it plays.
 */
let owner: object | null = null;
let sounding: SoundingBeat | null = null;
const listeners = new Set<() => void>();

function update(nextOwner: object | null, nextSounding: SoundingBeat | null): void {
  if (nextOwner === owner && nextSounding?.index === sounding?.index) return;
  owner = nextOwner;
  sounding = nextSounding;
  for (const listener of listeners) listener();
}

/** Calls `listener` whenever the shared player changes hands, starts or stops, or moves to another beat. Returns an unsubscribe function. */
export function onPlaybackChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface SharedPlayer {
  owner: object;
  owns: boolean;
  sounding: SoundingBeat | null;
}

/**
 * Lets a widget play through the shared player and see what it is playing.
 * Pass `owner` to `playTex`; `owns` is true from then until something else plays
 * or it stops, and `sounding` is the beat playing right now (null between sounds).
 * Stops when the widget goes, so leaving a card or page never leaves its sound playing.
 */
export function useSharedPlayer(): SharedPlayer {
  const [me] = useState(() => ({}));
  const owns = useSyncExternalStore(onPlaybackChange, () => owner === me, () => false);
  useEffect(() => () => {
    if (owner === me) void stopAll();
  }, [me]);
  const mine = useSyncExternalStore(onPlaybackChange, () => (owner === me ? sounding : null), () => null);
  return { owner: me, owns, sounding: mine };
}

/**
 * Plays a snippet of alphaTex through one hidden, shared player. Used by
 * chord diagrams, strum patterns and ear quizzes. Call it from a click handler.
 * Pass `owner` (from `useSharedPlayer`) to see when this playback is replaced or stopped, and what it is playing.
 */
export async function playTex(tex: string, opts: { loop?: boolean; owner?: object } = {}): Promise<void> {
  countPlay();
  const context = startAudio();
  const me = opts.owner ?? {};
  update(me, null);
  try {
    const api = await sharedApi();
    api.stop();
    replaceAudio(api, context);
    const midiReady = nextEvent(api.midiLoaded);
    api.tex(tex);
    await midiReady;
    const sound = guitarSound.get();
    const recordings = await downloadSound(sound);
    // Stopped, or replaced by another snippet, while the sound was loading.
    if (owner !== me) return;
    giveSound(api, sound, recordings);
    if (!api.isReadyForPlayback) await nextEvent(api.playerReady);
    if (owner !== me) return;
    api.isLooping = opts.loop ?? false;
    api.play();
  } catch (e) {
    reportAudioFault('failed', 'snippet', { context, error: e });
    if (owner === me) update(null, null);
    throw e;
  }
}

export async function stopAll(): Promise<void> {
  update(null, null);
  if (!shared) return;
  (await shared).stop();
}
