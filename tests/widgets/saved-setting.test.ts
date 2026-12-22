import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { savedSetting } from '@/widgets/saved-setting';

const Colour = z.enum(['red', 'blue']);
const colour = () => savedSetting('colour', Colour, 'red');
let stored: Map<string, string>;

beforeEach(() => {
  stored = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) });
});
afterEach(() => vi.unstubAllGlobals());

test('a setting is remembered, and listeners hear about changes', () => {
  const setting = colour();
  const listener = vi.fn();
  const stop = setting.subscribe(listener);
  expect(setting.get()).toBe('red');
  setting.set('blue');
  expect(listener).toHaveBeenCalledTimes(1);
  stop();
  setting.set('blue');
  expect(listener).toHaveBeenCalledTimes(1);
  // As after a reload.
  expect(colour().get()).toBe('blue');
});

test('a saved value that is no longer valid counts as unset', () => {
  stored.set('colour', '"green"');
  expect(colour().get()).toBe('red');
  stored.set('colour', 'not json');
  expect(colour().get()).toBe('red');
});

test('a setting still works when storage is refused', () => {
  vi.stubGlobal('localStorage', { getItem: () => { throw new Error('refused'); }, setItem: () => { throw new Error('refused'); } });
  const setting = colour();
  setting.set('blue');
  expect(setting.get()).toBe('blue');
});
