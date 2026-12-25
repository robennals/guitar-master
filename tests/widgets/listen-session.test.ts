import { afterEach, expect, test, vi } from 'vitest';
import type { Grade } from '@/music/listen';
import type { AlphaTabApi } from '@/widgets/alphatab';
import { ListenSession, newFrame, openMicrophone } from '@/widgets/listen-session';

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

/** A player on a bar holding one note, after a count-in bar and with the first bar shown again at the end. */
function onePlayedNote({ isLooping }: { isLooping: boolean }) {
  type Listener = (e: { state: number; currentTick: number; isSeek: boolean; modifiedTempo: number }) => void;
  const listeners = { state: new Set<Listener>(), position: new Set<Listener>(), finished: new Set<Listener>() };
  const on = (set: Set<Listener>) => ({ on: (fn: Listener) => (set.add(fn), () => set.delete(fn)) });
  const bar = (start: number) => ({ start, calculateDuration: () => 3840, timeSignatureNumerator: 4, timeSignatureDenominator: 4 });
  const player = {
    playerState: 0,
    isLooping,
    score: {
      masterBars: [bar(0), bar(3840), bar(7680)],
      tracks: [{ staves: [{ bars: [{ voices: [{ beats: [{ absolutePlaybackStart: 3840, playbackDuration: 3840, notes: [{ id: 7, realValue: 45, isDead: false, isTieDestination: false }] }] }] }] }] }],
    },
    playerStateChanged: on(listeners.state),
    playerPositionChanged: on(listeners.position),
    playerFinished: on(listeners.finished),
  };
  const send = (to: Set<Listener>, currentTick: number, isSeek: boolean) => {
    for (const fn of to) fn({ state: player.playerState, currentTick, isSeek, modifiedTempo: 60 });
  };
  let grades: ReadonlyMap<number, Grade> = new Map();
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const mic = { sampleRate: 48000, dead: () => false, read: () => {}, close: () => {} };
  new ListenSession(player as unknown as AlphaTabApi, mic, (results) => (grades = results.grades));
  return {
    marks: () => [...grades.values()],
    setState: (state: number) => {
      player.playerState = state;
      send(listeners.state, 0, false);
    },
    reach: (tick: number) => send(listeners.position, tick, false),
    seek: (tick: number) => send(listeners.position, tick, true),
    finish: () => send(listeners.finished, 0, false),
  };
}

test('going round a loop clears the marks as the cursor goes back, not at the next report', () => {
  const player = onePlayedNote({ isLooping: true });
  player.setState(1);
  player.reach(7600);
  player.finish();
  expect(player.marks()).toEqual(['miss']);
  // alphaTab's ticks can be a hair out.
  player.seek(3840.4);
  expect(player.marks()).toEqual([]);
});

test('marks stay up after the end, until the next Play', () => {
  const player = onePlayedNote({ isLooping: false });
  player.setState(1);
  player.reach(7600);
  player.finish();
  // alphaTab goes back to the start before it says it has stopped.
  player.seek(3840);
  player.setState(0);
  expect(player.marks()).toEqual(['miss']);
  player.setState(1);
  expect(player.marks()).toEqual([]);
});
