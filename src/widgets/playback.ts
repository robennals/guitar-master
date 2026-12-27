'use client';
import type { AlphaTabApi } from './alphatab';
import { countPlay, reportAudioFault, type AudioFault } from './audio-faults';
import { forgetSound, giveSound, type GuitarSound } from './guitar-sounds';
import { playInSilentMode, resetAudioSession, takeAudio, whenMicrophoneChanges } from './phone-audio';
import { audioContextOf, watchForStall } from './stall-watch';
import { nextEvent } from './synth';

/**
 * Starting and pausing tab players, with sound for only one at a time.
 *
 * A lesson has many players. Phones ration audio, and Safari may refuse to
 * start audio that wasn't made during a tap. So a player gets its audio when
 * Play is tapped, and gives it up when another player, or a chord, needs it.
 *
 * Browsers can also stop a player's audio without saying so. The cursor follows
 * the audio, so the player looks frozen. When that happens it's paused, the
 * learner is told, and the next tap on Play makes new audio.
 */

/** How long new audio may take to be ready. */
const READY_MS = 8000;

interface LivePlayer {
  api: AlphaTabApi;
  onTaken: () => void;
  onStuck: (again: boolean) => void;
  /** Its audio stopped working, so the next play needs new audio. */
  broken: boolean;
  /** Its new audio is still being set up. */
  starting: boolean;
  /** Where in the tab playback has got to. */
  tick: number;
  unsubscribe: (() => void)[];
}

let live: LivePlayer | null = null;
/** Times in a row that playing got stuck. */
let stuckInARow = 0;

whenMicrophoneChanges(() => {
  if (!live) return;
  const { api, onTaken } = live;
  // The player being listened along to keeps its place on show, and gets new audio at the next Play.
  if (api.playerState === 1) api.stop();
  releaseAudio(api);
  onTaken();
});

/** Where players that made way for a chord had got to. */
const places = new WeakMap<AlphaTabApi, number>();

/**
 * A chord or snippet is about to sound. The player keeps its place, and carries on at the next Play,
 * but its audio is closed and not just paused: with a tab's audio still open, an iPhone can keep the chord silent.
 */
function makeWay(): void {
  if (!live) return;
  const { api, onTaken } = live;
  if (api.playerState === 1) api.pause();
  places.set(api, live.tick);
  releaseAudio(api);
  onTaken();
}

/** Stops a player, back at the start. */
export function rewind(api: AlphaTabApi): void {
  api.stop();
  places.delete(api);
}

export interface Guitar {
  sound: GuitarSound;
  recordings: Uint8Array;
}

interface PlayOptions {
  /** Move the cursor without sounding the notes. */
  muted: boolean;
  /** Moves the player to where it should start, given where it had got to. Called once it has audio. */
  moveTo(tick: number): void;
  /** Called if another player, or a chord, takes over, which stops this one. */
  onTaken(): void;
  /** Called if the sound stops working, once the player is paused. `again` if new audio didn't fix it. */
  onStuck(again: boolean): void;
}

/**
 * Plays a paused or stopped player, from where it was; pauses a playing one.
 * Call it from a tap or click, and don't put anything that waits before it:
 * browsers only let audio start while they're handling the tap.
 */
export async function playPause(api: AlphaTabApi, guitar: Guitar, opts: PlayOptions): Promise<void> {
  if (api.playerState === 1) return api.pause();
  if (live?.api === api && live.starting) return;
  countPlay();
  takeAudio(makeWay);
  playInSilentMode();
  const tick = live?.api === api ? live.tick : (places.get(api) ?? 0);
  places.delete(api);
  const fresh = live?.api !== api || live.broken || !audioRunning(api);
  let fault: AudioFault = 'failed';
  let player: LivePlayer | null = null;
  try {
    player = fresh ? makeLive(api, opts) : live!;
    giveSound(api, guitar.sound, guitar.recordings);
    if (fresh) {
      player.starting = true;
      player.tick = tick;
      api.player?.output.activate();
      fault = 'not-ready';
      await nextEvent(api.playerReady, READY_MS);
      fault = 'failed';
      player.starting = false;
      // Another player was started, or the page was left, in the meantime.
      if (live !== player) return;
    }
    opts.moveTo(tick);
    if (api.score) api.changeTrackMute(api.score.tracks, opts.muted);
    fault = 'refused';
    if (!api.play()) throw new Error('alphaTab refused to play');
  } catch (error) {
    // It was given up while starting, so nobody is waiting for it.
    if (player && live !== player) return;
    stuck(api, fault, { error }, opts.onStuck);
  }
}

/** Pauses a player whose audio has stopped working, and says so. */
function stuck(api: AlphaTabApi, what: AudioFault, details: { detail?: string; error?: unknown }, onStuck: (again: boolean) => void): void {
  reportAudioFault(what, 'tab', { context: audioContextOf(api), ...details });
  if (live?.api === api) {
    live.broken = true;
    live.starting = false;
  }
  api.pause();
  resetAudioSession();
  stuckInARow++;
  onStuck(stuckInARow > 1);
}

/** Takes a player's audio away. Its tab stays on show, and `playPause` gives it new audio. */
export function releaseAudio(api: AlphaTabApi): void {
  if (live?.api !== api) return;
  for (const off of live.unsubscribe) off();
  live = null;
  setPlayerMode(api, 'Disabled');
}

function makeLive(api: AlphaTabApi, { onTaken, onStuck }: PlayOptions): LivePlayer {
  const previous = live;
  if (previous) {
    releaseAudio(previous.api);
    if (previous.api !== api) previous.onTaken();
  }
  setPlayerMode(api, 'EnabledSynthesizer');
  // New audio starts without a guitar.
  forgetSound(api);
  const player: LivePlayer = { api, onTaken, onStuck, broken: false, starting: false, tick: 0, unsubscribe: [] };
  player.unsubscribe.push(
    api.playerPositionChanged.on((e) => {
      player.tick = e.currentTick;
    }),
    watchForStall(api, {
      wake: () => api.player?.output.activate(),
      onMoving: () => {
        if (stuckInARow > 0) reportAudioFault('recovered', 'tab', { context: audioContextOf(api) });
        stuckInARow = 0;
      },
      onStall: (clockMoved) => stuck(api, 'stalled', { detail: clockMoved ? 'clock-moving' : 'clock-stopped' }, player.onStuck),
    }),
  );
  live = player;
  return player;
}

function setPlayerMode(api: AlphaTabApi, mode: 'Disabled' | 'EnabledSynthesizer'): void {
  api.settings.fillFromJson({ player: { playerMode: mode } });
  api.updateSettings();
}

/** False if the browser has paused a player's audio, such as after a call or a locked screen. */
function audioRunning(api: AlphaTabApi): boolean {
  const context = audioContextOf(api);
  return !context || context.state === 'running';
}
