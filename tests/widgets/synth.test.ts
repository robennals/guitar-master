import { expect, test } from 'vitest';
import { beatAt, nextEvent } from '@/widgets/synth';

test('nextEvent resolves when the emitter fires immediately on subscribe', async () => {
  let unsubscribed = false;
  const emitter = {
    on(fn: () => void) {
      fn();
      return () => { unsubscribed = true; };
    },
  };
  await nextEvent(emitter);
  expect(unsubscribed).toBe(true);
});

test('nextEvent resolves on a later event', async () => {
  let fire: () => void = () => {};
  const emitter = { on(fn: () => void) { fire = fn; return () => {}; } };
  const p = nextEvent(emitter);
  fire();
  await expect(p).resolves.toBeUndefined();
});

const beat = (start: number, duration: number, strings: number[]) => ({
  absolutePlaybackStart: start,
  playbackDuration: duration,
  notes: strings.map((string) => ({ string })),
});
const score = (...bars: ReturnType<typeof beat>[][]) => ({ tracks: [{ staves: [{ bars: bars.map((beats) => ({ voices: [{ beats }] })) }] }] });

test('beatAt finds the beat sounding at a tick, counting across bars, with strings from 0 = low E', () => {
  const s = score([beat(0, 480, [1, 2, 3, 4, 5, 6]), beat(480, 480, [])], [beat(960, 960, [4, 5, 6])]);
  expect(beatAt(s, 0)).toEqual({ index: 0, strings: [0, 1, 2, 3, 4, 5] });
  expect(beatAt(s, 479)).toEqual({ index: 0, strings: [0, 1, 2, 3, 4, 5] });
  // A rest is still a slot in the pattern, with nothing sounding.
  expect(beatAt(s, 480)).toEqual({ index: 1, strings: [] });
  expect(beatAt(s, 1000)).toEqual({ index: 2, strings: [3, 4, 5] });
});

test('beatAt is null after the last beat and for an empty score', () => {
  expect(beatAt(score([beat(0, 480, [1])]), 480)).toBe(null);
  expect(beatAt({ tracks: [] }, 0)).toBe(null);
});
