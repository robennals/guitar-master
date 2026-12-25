'use client';
import { expectedNotes, Grader, STRICTNESS, type Grade } from '@/music/listen';
import { hear, type Hearing } from '@/music/pitch';
import type { AlphaTabApi } from './alphatab';
import { noteMicrophone, reportAudioFault } from './audio-faults';
import { countInTicks, endTick } from './count-in';
import { getListenSettings, silenceLevel } from './listen-settings';
import { allowMicrophone } from './phone-audio';

/** Samples analysed per frame: about 170 ms, enough to tell neighbouring low notes apart in a chord. */
const FRAME_SIZE = 8192;
/** How far behind "now" the analysed audio is centred: most of the frame, plus the microphone's own delay. */
const AUDIO_DELAY_MS = 90;
/** Analysing every animation frame is wasted effort; this often is plenty. */
const FRAME_INTERVAL_MS = 30;
/** How far past alphaTab's last position report to guess where the cursor is. Its reports come every 50–100 ms. */
const MAX_EXTRAPOLATE_MS = 250;
/** alphaTab's ticks in a quarter note. */
const TICKS_PER_QUARTER = 960;

export interface Microphone {
  sampleRate: number;
  /** True while nothing at all is arriving, not even hiss: the browser says the microphone is on, but it isn't working. */
  dead(): boolean;
  /** Copies the most recent `FRAME_SIZE` samples into `into`. */
  read(into: Float32Array<ArrayBuffer>): void;
  close(): void;
}

/**
 * Asks for the microphone, with the browser's voice-call processing turned
 * off: echo cancellation and noise suppression treat a held guitar note as
 * noise to remove. Call from a click handler, so Safari lets audio start.
 *
 * Never waits for the audio to start: on an iPad, `AudioContext.resume()`
 * called after the permission prompt can stay pending until the next tap,
 * which left the Listen button doing nothing.
 */
export async function openMicrophone(): Promise<Microphone> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('this browser can’t use the microphone here (it needs a secure https page)');
  }
  const microphoneClosed = allowMicrophone();
  noteMicrophone();
  // Made and started before the permission prompt, while the click still counts as the user starting audio.
  let context = new AudioContext();
  void context.resume().catch(() => {});
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    let analyser = analyse(context, stream);
    let stopWaking = keepAwake(context);
    /** When a real microphone last sent anything: even a quiet room is never exactly zero. */
    let lastSound = performance.now();
    let rebuilds = 0;
    let reportedDead = false;
    const dead = () => performance.now() - lastSound > SILENT_MS * (MAX_REBUILDS + 1);

    /** iOS can start the microphone at a different sample rate from audio made before it, which then only ever hears silence. */
    function rebuild() {
      stopWaking();
      void context.close();
      context = new AudioContext();
      void context.resume().catch(() => {});
      analyser = analyse(context, stream);
      stopWaking = keepAwake(context);
    }

    return {
      get sampleRate() {
        return context.sampleRate;
      },
      read: (into) => {
        analyser.getFloatTimeDomainData(into);
        const now = performance.now();
        if (into.some((sample) => sample !== 0)) {
          lastSound = now;
          rebuilds = 0;
        } else if (rebuilds < MAX_REBUILDS && now - lastSound > SILENT_MS * (rebuilds + 1)) {
          rebuilds++;
          rebuild();
        } else if (dead() && !reportedDead) {
          reportedDead = true;
          reportAudioFault('mic-silent', 'microphone', { context });
        }
      },
      dead,
      close: () => {
        stopWaking();
        for (const track of stream.getTracks()) track.stop();
        void context.close();
        microphoneClosed();
      },
    };
  } catch (e) {
    void context.close();
    microphoneClosed();
    if (!isRefusal(e)) reportAudioFault('mic-failed', 'microphone', { error: e });
    throw e;
  }
}

/** Whether opening the microphone failed because someone, or their browser settings, said no. */
function isRefusal(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'NotAllowedError';
}

/** Why the microphone didn't open, to show after "Couldn't listen:". */
export function microphoneProblem(error: unknown): string {
  if (isRefusal(error)) return 'the microphone is blocked — allow it in your browser’s site settings';
  return error instanceof Error ? error.message : String(error);
}

/** How long exact silence from the microphone means something's wrong, and how often to try new audio before saying so. */
const SILENT_MS = 700;
const MAX_REBUILDS = 3;

function analyse(context: AudioContext, stream: MediaStream): AnalyserNode {
  const analyser = context.createAnalyser();
  analyser.fftSize = FRAME_SIZE;
  context.createMediaStreamSource(stream).connect(analyser);
  return analyser;
}

/** Taps Safari counts as the user starting audio. */
const TAP_EVENTS = ['touchend', 'click'] as const;

/**
 * Restarts the audio whenever it isn't running, now and on every tap (such
 * as pressing Play): iPad Safari may hold it paused after the permission
 * prompt, or pause it when the microphone turns on, until the user taps again.
 * Returns a function that stops doing so.
 */
function keepAwake(context: AudioContext): () => void {
  const wake = () => {
    if (context.state !== 'running' && context.state !== 'closed') void context.resume().catch(() => {});
  };
  wake();
  for (const type of TAP_EVENTS) document.addEventListener(type, wake, { capture: true, passive: true });
  return () => {
    for (const type of TAP_EVENTS) document.removeEventListener(type, wake, { capture: true });
  };
}

/** Analyses what the microphone hears right now, allowing for the room and guitar measured in the microphone's settings. */
export function hearNow(mic: Microphone, frame: Float32Array<ArrayBuffer>): Hearing {
  const settings = getListenSettings();
  mic.read(frame);
  return hear(frame, mic.sampleRate, { silence: silenceLevel(settings), tuningCents: settings.tuningCents });
}

/** A buffer the size `Microphone.read` fills. */
export function newFrame(): Float32Array<ArrayBuffer> {
  return new Float32Array(FRAME_SIZE);
}

export interface ListenResults {
  grades: ReadonlyMap<number, Grade>;
  /** How many notes got each grade so far this run. */
  soFar: Record<Grade, number>;
  /** The tally of the last finished run through the tab, if any. */
  lastRun: Record<Grade, number> | null;
}

/**
 * Listens to the learner play along with a muted alphaTab player, grading
 * each note against what the cursor was on when it was heard.
 *
 * A run starts when playback starts from the top, each time a loop goes
 * round, or when the learner goes back to an earlier note. Carrying on after a
 * pause goes back a bar to get ready, but that's the same run. Each run starts
 * with nothing graded, from the moment the cursor goes back.
 */
export class ListenSession {
  private readonly grader: Grader;
  private readonly frame = newFrame();
  private readonly unsubscribe: (() => void)[] = [];
  private lastRun: Record<Grade, number> | null = null;
  /** Where the cursor was at alphaTab's last report, and when (performance.now()). */
  private lastTick = 0;
  private lastAt = 0;
  private ticksPerMs = 0;
  /** The furthest tick this run has reached. */
  private furthest = -1;
  /** Whether playing on starts a new run. */
  private runOver = false;
  /** Where the notes start, after the count-in bar, which is also how far a pause goes back. */
  private readonly musicStart: number;
  /** True once the tab is playing. */
  private running = false;
  private rafId = 0;
  private lastFrameAt = 0;

  constructor(
    private readonly api: AlphaTabApi,
    readonly mic: Microphone,
    private readonly onChange: (results: ListenResults) => void,
  ) {
    this.musicStart = api.score ? countInTicks(api.score) : 0;
    const { score } = api;
    // The first bar is drawn again after the end, but isn't played there.
    this.grader = new Grader(score ? expectedNotes(score).filter((note) => note.startTick < endTick(score)) : []);
    this.unsubscribe.push(
      api.playerPositionChanged.on((e) => this.onPosition(e.currentTick, e.isSeek, e.modifiedTempo)),
      api.playerStateChanged.on((e) => this.onState(e.state === 1)),
      api.playerFinished.on(() => this.finishRun()),
    );
    this.emit();
  }

  /** Stops listening and lets go of the microphone. */
  close(): void {
    cancelAnimationFrame(this.rafId);
    for (const off of this.unsubscribe) off();
    this.mic.close();
  }

  private emit(): void {
    this.onChange({ grades: new Map(this.grader.grades), soFar: this.grader.tally(), lastRun: this.lastRun });
  }

  private onState(playing: boolean): void {
    cancelAnimationFrame(this.rafId);
    // Wait for the first real one before listening.
    this.running = false;
    if (!playing) return;
    if (this.runOver) this.startRun();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private onPosition(tick: number, isSeek: boolean, tempo: number): void {
    const now = performance.now();
    if (!isSeek && this.running && tick > this.lastTick && now - this.lastAt > 10) {
      this.ticksPerMs = (tick - this.lastTick) / (now - this.lastAt);
    } else if (this.ticksPerMs === 0) {
      this.ticksPerMs = (tempo * TICKS_PER_QUARTER) / 60000;
    }
    // alphaTab's ticks can be a hair out, from being turned into milliseconds and back.
    if (isSeek && tick <= this.musicStart + 1) {
      // A finished run that loops starts again now. Stopping leaves the grades to look at until the next Play;
      // alphaTab still says it's playing as it goes back to the start to stop.
      if (this.runOver && this.api.isLooping && this.api.playerState === 1) this.startRun();
      else this.runOver = true;
    }
    if (!isSeek && this.api.playerState === 1) {
      if (tick < this.furthest - this.musicStart - TICKS_PER_QUARTER / 4) this.startRun();
      this.running = true;
      this.furthest = Math.max(this.furthest, tick);
    }
    this.lastTick = tick;
    this.lastAt = now;
  }

  private startRun(): void {
    this.grader.reset();
    this.furthest = -1;
    this.runOver = false;
    this.emit();
  }

  /** Grades what's left of a run that reached the end, and remembers its tally. */
  private finishRun(): void {
    this.grader.settle(Infinity, 0);
    this.lastRun = this.grader.tally();
    this.runOver = true;
    this.emit();
  }

  private readonly tick = (now: number): void => {
    this.rafId = requestAnimationFrame(this.tick);
    if (!this.running || now - this.lastFrameAt < FRAME_INTERVAL_MS) return;
    this.lastFrameAt = now;
    const sinceReport = Math.min(now - AUDIO_DELAY_MS - this.lastAt, MAX_EXTRAPOLATE_MS);
    const cursor = this.lastTick + sinceReport * this.ticksPerMs;
    // Read every frame, so a strictness chosen mid-run applies at once.
    this.grader.rules = STRICTNESS[getListenSettings().strictness];
    const slack = this.grader.rules.slackMs * this.ticksPerMs;
    const heard = this.grader.hear(cursor, slack, hearNow(this.mic, this.frame));
    const settled = this.grader.settle(cursor, slack);
    if (heard || settled) this.emit();
  };
}
