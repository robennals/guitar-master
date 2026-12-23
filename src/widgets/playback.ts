'use client';
import type { AlphaTabApi } from './alphatab';
import { forgetSound, giveSound, type GuitarSound } from './guitar-sounds';
import { playInSilentMode } from './phone-audio';
import { nextEvent } from './synth';

/**
 * Starting and pausing tab players, with sound for only one at a time.
 *
 * A lesson has many players. Phones ration audio, and Safari may refuse to
 * start audio that wasn't made during a tap. So a player gets its audio when
 * Play is tapped, and gives it up when another player needs it.
 */

interface LivePlayer {
  api: AlphaTabApi;
  onTaken: () => void;
  /** Its new audio is still being set up. */
  starting: boolean;
  /** Playing, but still counting in. */
  countingIn: boolean;
  /** Where in the tab playback has got to. */
  tick: number;
  unsubscribe: (() => void)[];
}

let live: LivePlayer | null = null;

export interface Guitar {
  sound: GuitarSound;
  recordings: Uint8Array;
}

interface PlayOptions {
  /** Move the cursor without sounding the notes. */
  muted: boolean;
  /** Called if another player takes over, which stops this one. */
  onTaken(): void;
}

/**
 * Plays a paused or stopped player, from where it was; pauses a playing one.
 * Call it from a tap or click, and don't put anything that waits before it:
 * browsers only let audio start while they're handling the tap.
 */
export async function playPause(api: AlphaTabApi, guitar: Guitar, opts: PlayOptions): Promise<void> {
  if (api.playerState === 1) return pause(api);
  if (live?.api === api && live.starting) return;
  playInSilentMode();
  const tick = live?.api === api ? live.tick : 0;
  const fresh = live?.api !== api || !audioRunning(api);
  const player = fresh ? makeLive(api, opts.onTaken) : live!;
  giveSound(api, guitar.sound, guitar.recordings);
  if (fresh) {
    player.starting = true;
    api.player?.output.activate();
    await nextEvent(api.playerReady);
    player.starting = false;
    // Another player was started, or the page was left, in the meantime.
    if (live !== player) return;
    if (tick > 0) api.tickPosition = tick;
  }
  if (api.score) api.changeTrackMute(api.score.tracks, opts.muted);
  api.play();
}

function pause(api: AlphaTabApi): void {
  if (live?.api !== api || !live.countingIn) return api.pause();
  // Paused during a count-in, alphaTab never gets past the next one: silence, with the cursor stuck. Stopping resets it.
  const { tick } = live;
  api.stop();
  api.tickPosition = tick;
}

/** Takes a player's audio away. Its tab stays on show, and `playPause` gives it new audio. */
export function releaseAudio(api: AlphaTabApi): void {
  if (live?.api !== api) return;
  for (const off of live.unsubscribe) off();
  live = null;
  setPlayerMode(api, 'Disabled');
}

function makeLive(api: AlphaTabApi, onTaken: () => void): LivePlayer {
  const previous = live;
  if (previous) {
    releaseAudio(previous.api);
    if (previous.api !== api) previous.onTaken();
  }
  setPlayerMode(api, 'EnabledSynthesizer');
  // New audio starts without a guitar.
  forgetSound(api);
  const player: LivePlayer = { api, onTaken, starting: false, countingIn: false, tick: 0, unsubscribe: [] };
  player.unsubscribe.push(
    api.playerStateChanged.on((e) => {
      player.countingIn = e.state === 1 && api.countInVolume > 0;
    }),
    // Not sent during the count-in.
    api.playerPositionChanged.on((e) => {
      player.tick = e.currentTick;
      if (!e.isSeek) player.countingIn = false;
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
  const output = api.player?.output;
  if (!output || !('context' in output) || !(output.context instanceof AudioContext)) return true;
  return output.context.state === 'running';
}
