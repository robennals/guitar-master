import { beforeEach, expect, test, vi } from 'vitest';
import { allowMicrophone, playInSilentMode } from '@/widgets/phone-audio';

const session = { type: 'auto' };
beforeEach(() => {
  session.type = 'auto';
  vi.stubGlobal('navigator', { audioSession: session });
});

test('playing asks iOS to ignore the silent switch', () => {
  playInSilentMode();
  expect(session.type).toBe('playback');
});

test('playing leaves recording possible until every microphone is closed', () => {
  playInSilentMode();
  const closeA = allowMicrophone();
  const closeB = allowMicrophone();
  expect(session.type).toBe('auto');
  closeA();
  closeA();
  playInSilentMode();
  expect(session.type).toBe('auto');
  closeB();
  playInSilentMode();
  expect(session.type).toBe('playback');
});

test('browsers without audio sessions are left alone', () => {
  vi.stubGlobal('navigator', {});
  expect(() => { playInSilentMode(); allowMicrophone()(); }).not.toThrow();
});
