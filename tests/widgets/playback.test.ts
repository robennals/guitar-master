import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { AlphaTabApi } from '@/widgets/alphatab';
import { takeAudio } from '@/widgets/phone-audio';
import { playPause, releaseAudio, rewind } from '@/widgets/playback';

const guitar = { sound: 'steel' as const, recordings: new Uint8Array() };

class FakeAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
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
    play: vi.fn(() => {
      setState(1);
      return true;
    }),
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
    options: { muted: false, moveTo: vi.fn(), onTaken: vi.fn(), onStuck: vi.fn() },
    api: player as unknown as AlphaTabApi,
    reach: (currentTick: number) => {
      for (const fn of listeners.position) fn({ currentTick, isSeek: false });
    },
  };
}

const track = vi.fn();

beforeEach(() => {
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('document', { visibilityState: 'visible' });
  vi.stubGlobal('window', { ennals: { track } });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  track.mockClear();
});

afterEach(() => vi.useRealTimers());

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

test('audio that freezes while claiming to run is noticed, reported, and replaced at the next Play', async () => {
  vi.useFakeTimers();
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  a.reach(500);
  a.reach(1000);
  vi.advanceTimersByTime(600);
  expect(a.options.onStuck).not.toHaveBeenCalled();

  vi.advanceTimersByTime(2500);
  expect(a.context.state).toBe('running');
  expect(a.player.playerState).toBe(0);
  expect(a.options.onStuck).toHaveBeenCalledExactlyOnceWith(false);
  expect(track).toHaveBeenLastCalledWith('error', expect.objectContaining({ area: 'audio', code: 'stalled', where: 'tab', state: 'running none no-mic', detail: 'clock-stopped' }));

  // Play makes new audio, and carries on from the same place.
  await playPause(a.api, guitar, a.options);
  expect(a.modes).toEqual(['EnabledSynthesizer', 'Disabled', 'EnabledSynthesizer']);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(1000);

  // Still nothing: say it's more serious this time.
  vi.advanceTimersByTime(2500);
  expect(a.options.onStuck).toHaveBeenLastCalledWith(true);

  await playPause(a.api, guitar, a.options);
  a.reach(1500);
  a.reach(1600);
  vi.advanceTimersByTime(600);
  expect(track).toHaveBeenLastCalledWith('error', expect.objectContaining({ code: 'recovered' }));
  releaseAudio(a.api);
});

test('a paused player, or one on a hidden page, is not called stuck', async () => {
  vi.useFakeTimers();
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  await playPause(a.api, guitar, a.options);
  vi.advanceTimersByTime(10_000);
  await playPause(a.api, guitar, a.options);
  vi.stubGlobal('document', { visibilityState: 'hidden' });
  vi.advanceTimersByTime(10_000);
  expect(a.options.onStuck).not.toHaveBeenCalled();
  releaseAudio(a.api);
});

test('a player whose audio never becomes ready can be tried again', async () => {
  vi.useFakeTimers();
  const a = fakePlayer();
  const ready = a.player.playerReady.on;
  a.player.playerReady.on = () => () => {};
  const playing = playPause(a.api, guitar, a.options);
  await vi.advanceTimersByTimeAsync(10_000);
  await playing;
  expect(a.options.onStuck).toHaveBeenCalledTimes(1);
  expect(track).toHaveBeenLastCalledWith('error', expect.objectContaining({ code: 'not-ready' }));

  a.player.playerReady.on = ready;
  await playPause(a.api, guitar, a.options);
  expect(a.player.playerState).toBe(1);
  releaseAudio(a.api);
});

test('playing a chord or snippet closes the audio of the tab, which keeps its place', async () => {
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  a.reach(1000);
  const snippet = vi.fn();
  takeAudio(snippet);
  expect(a.player.playerState).toBe(0);
  expect(a.modes).toEqual(['EnabledSynthesizer', 'Disabled']);
  expect(a.options.onTaken).toHaveBeenCalledTimes(1);
  await playPause(a.api, guitar, a.options);
  expect(snippet).toHaveBeenCalledTimes(1);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(1000);
  releaseAudio(a.api);
});

test('going back to the start after a chord forgets the place', async () => {
  const a = fakePlayer();
  await playPause(a.api, guitar, a.options);
  a.reach(1000);
  takeAudio(vi.fn());
  rewind(a.api);
  await playPause(a.api, guitar, a.options);
  expect(a.options.moveTo).toHaveBeenLastCalledWith(0);
  releaseAudio(a.api);
});
