import { beforeEach, expect, test, vi } from 'vitest';
import type { AlphaTabApi } from '@/widgets/alphatab';
import { playPause, releaseAudio } from '@/widgets/playback';

const guitar = { sound: 'steel' as const, recordings: new Uint8Array() };

class FakeAudioContext {
  state: AudioContextState = 'running';
}

/** Just enough of an alphaTab player: it records what it's told, and `emit` sends its events. */
function fakePlayer() {
  const listeners = { state: new Set<(e: { state: number }) => void>(), position: new Set<(e: { currentTick: number; isSeek: boolean }) => void>() };
  const on = <T>(set: Set<T>) => ({ on: (fn: T) => (set.add(fn), () => set.delete(fn)) });
  const context = new FakeAudioContext();
  const modes: string[] = [];
  const setState = (state: number) => {
    player.playerState = state;
    for (const fn of listeners.state) fn({ state });
  };
  const player = {
    playerState: 0,
    score: { tracks: ['guitar'] },
    player: { output: { context, activate: vi.fn() } },
    playerReady: { on: (fn: () => void) => (fn(), () => {}) },
    settings: { fillFromJson: (s: { player: { playerMode: string } }) => modes.push(s.player.playerMode) },
    updateSettings: vi.fn(),
    loadSoundFont: vi.fn(),
    changeTrackMute: vi.fn(),
    play: vi.fn(() => setState(1)),
    pause: vi.fn(() => setState(0)),
    stop: vi.fn(() => {
      for (const fn of listeners.position) fn({ currentTick: 0, isSeek: true });
      setState(0);
    }),
    playerStateChanged: on(listeners.state),
    playerPositionChanged: on(listeners.position),
  };
  return {
    player,
    context,
    modes,
    options: { muted: false, moveTo: vi.fn(), onTaken: vi.fn() },
    api: player as unknown as AlphaTabApi,
    reach: (currentTick: number) => {
      for (const fn of listeners.position) fn({ currentTick, isSeek: false });
    },
  };
}

beforeEach(() => vi.stubGlobal('AudioContext', FakeAudioContext));

test('only one player has audio at a time', async () => {
  const a = fakePlayer();
  const b = fakePlayer();
  await playPause(a.api, guitar, a.options);
  // Impatient second tap while it's starting.
  await Promise.all([1, 2].map(() => playPause(b.api, guitar, b.options)));
  expect(a.options.onTaken).toHaveBeenCalledTimes(1);
  expect(a.modes).toEqual(['EnabledSynthesizer', 'Disabled']);
  expect(b.modes).toEqual(['EnabledSynthesizer']);
  expect(b.player.playerState).toBe(1);
  releaseAudio(b.api);
});

test('playing on after a pause says where it had got to', async () => {
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(0);
  a.reach(1000);
  await playPause(a.api, guitar, a.options);
  expect(a.player.pause).toHaveBeenCalledTimes(1);
  await playPause(a.api, guitar, a.options);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(1000);
  releaseAudio(a.api);
});

test('a player whose audio the browser has halted gets new audio, its guitar back, and its place', async () => {
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  a.reach(1000);
  await playPause(a.api, guitar, a.options);
  a.context.state = 'suspended';
  await playPause(a.api, guitar, { ...a.options, muted: true });
  expect(a.modes).toEqual(['EnabledSynthesizer', 'Disabled', 'EnabledSynthesizer']);
  expect(a.player.loadSoundFont).toHaveBeenCalledTimes(2);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(1000);
  expect(a.player.changeTrackMute).toHaveBeenLastCalledWith(['guitar'], true);
  releaseAudio(a.api);
});
