import { expect, test } from 'vitest';
import { currentOwner, nextEvent, onOwnerChange, stopAll } from '@/widgets/synth';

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

test('stopAll releases the shared player and tells subscribers, until they unsubscribe', async () => {
  const seen: (object | null)[] = [];
  const unsubscribe = onOwnerChange((owner) => seen.push(owner));
  await stopAll();
  expect(currentOwner()).toBe(null);
  expect(seen).toEqual([null]);
  unsubscribe();
  await stopAll();
  expect(seen).toEqual([null]);
});
