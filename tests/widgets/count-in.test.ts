import { expect, test, vi } from 'vitest';
import type { AlphaTabApi } from '@/widgets/alphatab';
import { watchCountIn } from '@/widgets/count-in';

function fakePlayer(countInVolume: number) {
  let state: (e: { state: number }) => void = () => {};
  let midi: (e: { events: object[] }) => void = () => {};
  const api = {
    countInVolume,
    playbackSpeed: 0.5,
    tickPosition: 0,
    tickCache: null,
    playerStateChanged: { on: (fn: typeof state) => ((state = fn), () => {}) },
    midiEventsPlayed: { on: (fn: typeof midi) => ((midi = fn), () => {}) },
  } as unknown as AlphaTabApi;
  const listener = { onStart: vi.fn(), onClick: vi.fn(), onEnd: vi.fn() };
  watchCountIn(api, listener);
  const click = (beat: number) => ({ metronomeNumerator: beat, metronomeDurationInMilliseconds: 500 });
  return { listener, click, setState: (s: number) => state({ state: s }), play: (...events: object[]) => midi({ events }) };
}

test('reports the clicks between the two times alphaTab says it is playing', () => {
  const { listener, click, setState, play } = fakePlayer(1);
  setState(1);
  expect(listener.onStart).toHaveBeenCalledTimes(1);
  play(click(1), click(0));
  // The latest, at the speed it's playing.
  expect(listener.onClick.mock.calls).toEqual([[{ beat: 1, ms: 1000 }]]);
  setState(1);
  expect(listener.onEnd).toHaveBeenCalledTimes(1);
  // The metronome during the tab isn't a count-in.
  play(click(0));
  expect(listener.onClick).toHaveBeenCalledTimes(1);
});

test('pausing ends a count-in, and playing again starts another', () => {
  const { listener, setState } = fakePlayer(1);
  setState(1);
  setState(0);
  expect(listener.onEnd).toHaveBeenCalledTimes(1);
  setState(1);
  expect(listener.onStart).toHaveBeenCalledTimes(2);
});

test('with the count-in off, there is nothing to report', () => {
  const { listener, setState } = fakePlayer(0);
  setState(1);
  expect(listener.onStart).not.toHaveBeenCalled();
});
