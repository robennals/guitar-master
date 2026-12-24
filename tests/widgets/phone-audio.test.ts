import { beforeEach, expect, test, vi } from 'vitest';
import { allowMicrophone, playInSilentMode, whenMicrophoneChanges } from '@/widgets/phone-audio';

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
  expect(session.type).toBe('play-and-record');
  closeA();
  closeA();
  playInSilentMode();
  expect(session.type).toBe('play-and-record');
  closeB();
  playInSilentMode();
  expect(session.type).toBe('playback');
});

test('browsers without audio sessions are left alone', () => {
  vi.stubGlobal('navigator', {});
  expect(() => { playInSilentMode(); allowMicrophone()(); }).not.toThrow();
});

test('players let go of their audio when the first microphone opens and the last one closes', () => {
  const letGo = vi.fn();
  const forget = whenMicrophoneChanges(letGo);
  const closeA = allowMicrophone();
  const closeB = allowMicrophone();
  expect(letGo).toHaveBeenCalledTimes(1);
  closeA();
  expect(letGo).toHaveBeenCalledTimes(1);
  closeB();
  expect(letGo).toHaveBeenCalledTimes(2);
  forget();
  allowMicrophone()();
  expect(letGo).toHaveBeenCalledTimes(2);
});
