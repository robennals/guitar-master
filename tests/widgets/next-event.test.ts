import { expect, test } from 'vitest';
import { nextEvent } from '@/widgets/synth';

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
