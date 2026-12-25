import { afterEach, expect, test, vi } from 'vitest';
import { newFrame, openMicrophone } from '@/widgets/listen-session';

/** An AudioContext like iPad Safari's after the permission prompt: suspended, with `resume()` never settling until a tap. */
class StuckAudioContext {
  static last: StuckAudioContext;
  static made = 0;
  /** What every sample from the microphone is. */
  static sound = 0;
  state: AudioContextState = 'suspended';
  sampleRate = 48000;
  resumes = 0;
  constructor() {
    StuckAudioContext.last = this;
    StuckAudioContext.made++;
  }
  resume() {
    this.resumes++;
    return new Promise<void>(() => {});
  }
  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
  createAnalyser() {
    return { fftSize: 0, getFloatTimeDomainData: (into: Float32Array) => into.fill(StuckAudioContext.sound) };
  }
  createMediaStreamSource() {
    return { connect: () => {} };
  }
}

function stubBrowser() {
  const track = { stop: vi.fn() };
  vi.stubGlobal('AudioContext', StuckAudioContext);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) } });
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('window', {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  return track;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  StuckAudioContext.sound = 0;
});

test('a microphone that sends nothing at all gets new audio, and is called dead if that does not help', async () => {
  vi.useFakeTimers({ toFake: ['performance'] });
  stubBrowser();
  const mic = await openMicrophone();
  const made = StuckAudioContext.made;
  const listenFor = (ms: number) => {
    for (let t = 0; t < ms; t += 100) {
      vi.advanceTimersByTime(100);
      mic.read(newFrame());
    }
  };
  listenFor(600);
  expect(StuckAudioContext.made).toBe(made);
  listenFor(300);
  expect(StuckAudioContext.made).toBe(made + 1);
  expect(mic.dead()).toBe(false);
  listenFor(5000);
  expect(StuckAudioContext.made).toBe(made + 3);
  expect(mic.dead()).toBe(true);

  // The faintest hiss means it works.
  StuckAudioContext.sound = 1e-6;
  listenFor(100);
  expect(mic.dead()).toBe(false);
  mic.close();
});

test('openMicrophone does not wait for audio that Safari holds paused', async () => {
  stubBrowser();
  const mic = await openMicrophone();
  expect(mic.sampleRate).toBe(48000);
  mic.close();
});

test('the microphone restarts paused audio on the next tap, until closed', async () => {
  const track = stubBrowser();
  const mic = await openMicrophone();
  const context = StuckAudioContext.last;
  const before = context.resumes;

  document.dispatchEvent(new Event('touchend'));
  expect(context.resumes).toBe(before + 1);
  document.dispatchEvent(new Event('click'));
  expect(context.resumes).toBe(before + 2);

  mic.close();
  expect(track.stop).toHaveBeenCalled();
  document.dispatchEvent(new Event('click'));
  expect(context.resumes).toBe(before + 2);
});
