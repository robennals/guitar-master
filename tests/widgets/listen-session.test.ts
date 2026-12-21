import { afterEach, expect, test, vi } from 'vitest';
import { openMicrophone } from '@/widgets/listen-session';

/** An AudioContext like iPad Safari's after the permission prompt: suspended, with `resume()` never settling until a tap. */
class StuckAudioContext {
  static last: StuckAudioContext;
  state: AudioContextState = 'suspended';
  sampleRate = 48000;
  resumes = 0;
  constructor() {
    StuckAudioContext.last = this;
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
    return { fftSize: 0, getFloatTimeDomainData: () => {} };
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
  return track;
}

afterEach(() => {
  vi.unstubAllGlobals();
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
