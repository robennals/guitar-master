'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Mic } from 'lucide-react';
import { checkTuning, noiseLevel, openStringNear, SENSITIVITY_RANGE, tunerPitch, tunerReading } from '@/music/calibrate';
import { judge, STRICTNESS, type ExpectedNote, type Match, type Strictness } from '@/music/listen';
import { rms } from '@/music/pitch';
import { getListenSettings, silenceLevel, updateListenSettings, useListenSettings } from './listen-settings';
import { hearNow, newFrame, type Microphone } from './listen-session';
import { useMicrophone } from './use-hearing';

/** How often the panel updates what it shows. */
const UPDATE_MS = 50;
/** How long a sound stays "heard" or graded after it stops, so the words don't flicker. */
const HOLD_MS = 600;
/** How long to measure background noise for. */
const NOISE_MS = 2000;
/** Tuner readings kept per string; their middle is the string's tuning. */
const READINGS_KEPT = 15;

const STRING_NAMES: Record<number, string> = { 6: 'low E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'high E' };

const STRICTNESS_HELP: Record<Strictness, string> = {
  relaxed: 'Right note in any octave counts, chords need each note only faintly, and timing is loose.',
  normal: 'Notes must be in tune to within half a semitone; the wrong octave is only “nearly”.',
  strict: 'Notes must be well in tune, ring clearly, and come close to the beat.',
};

/** Notes to try grading with, all low on the neck. */
const TRY_NOTES: { label: string; midi: number }[] = [
  { label: 'the open A string', midi: 45 },
  { label: '3rd fret on the low E string (G)', midi: 43 },
  { label: '2nd fret on the G string (A)', midi: 57 },
  { label: '1st fret on the B string (C)', midi: 60 },
];

/** Live readings, refreshed every UPDATE_MS. */
interface Live {
  level: number;
  /** Something was loud enough to count as playing, just now. */
  loudEnough: boolean;
  /** What the tuner hears, as a MIDI number. */
  pitch: number | null;
  /** The browser says the microphone is on, but nothing is arriving. */
  dead: boolean;
  tryMatch: Match | 'silent';
}

interface Props {
  mic: Microphone;
  onClose(): void;
}

/**
 * Sets how sensitive listening is, which is what most needs fitting to a
 * room, a microphone and a guitar: measure the room while it's quiet, then
 * check that a softly played note is heard, and slide if it isn't.
 *
 * Folded away, for those who need them:
 * - **Test it:** grades a single note live.
 * - **Tuning:** a check of each open string. A guitar a little flat or sharp
 *   overall is allowed for; a string out of tune with the others is pointed out to fix.
 * - **Strictness:** how close counts as right.
 */
export function MicSetupPanel({ mic, onClose }: Props) {
  const settings = useListenSettings();
  const [live, setLive] = useState<Live>({ level: 0, loudEnough: false, pitch: null, dead: false, tryMatch: 'silent' });
  const [strings, setStrings] = useState<ReadonlyMap<number, number>>(new Map());
  const [measuringNoise, setMeasuringNoise] = useState(false);
  const [tryIndex, setTryIndex] = useState(0);
  const target = TRY_NOTES[tryIndex];
  const targetRef = useRef(target);
  targetRef.current = target;
  const noiseReadings = useRef<number[] | null>(null);

  useEffect(() => {
    const frame = newFrame();
    const readings = new Map<number, number[]>();
    /** The best match for the try-it note over the last moment, so a flicker of silence doesn't hide it. */
    let held: { match: Match; until: number } = { match: null, until: 0 };
    let loudUntil = 0;
    const timer = setInterval(() => {
      const now = performance.now();
      const heard = hearNow(mic, frame);
      const level = rms(frame);
      noiseReadings.current?.push(level);
      if (level >= silenceLevel(getListenSettings())) loudUntil = now + HOLD_MS;
      // The tuner shows concert pitch, not pitch relative to the guitar's tuning, so it reads the raw pitch.
      const pitch = tunerPitch(frame, mic.sampleRate, silenceLevel(getListenSettings()));
      const open = pitch === null ? null : openStringNear(pitch);
      if (open) {
        const kept = [...(readings.get(open.string) ?? []), open.cents].slice(-READINGS_KEPT);
        readings.set(open.string, kept);
        const middle = [...kept].sort((a, b) => a - b)[Math.floor(kept.length / 2)];
        setStrings((prev) => (prev.get(open.string) === middle ? prev : new Map(prev).set(open.string, middle)));
      }
      const note: ExpectedNote = { id: 0, midi: targetRef.current.midi, startTick: 0, endTick: 0, inChord: false, octaves: [] };
      const match = judge(note, heard, STRICTNESS[getListenSettings().strictness]);
      const rank = (m: Match) => (m === 'exact' ? 2 : m === 'near' ? 1 : 0);
      const silent = !heard.pitch && heard.strength(note.midi) === 0;
      if (!silent && (rank(match) >= rank(held.match) || now > held.until)) held = { match, until: now + HOLD_MS };
      setLive({ level, loudEnough: now < loudUntil, pitch, dead: mic.dead(), tryMatch: silent && now > held.until ? 'silent' : held.match });
    }, UPDATE_MS);
    return () => clearInterval(timer);
  }, [mic]);

  function measureNoise() {
    noiseReadings.current = [];
    setMeasuringNoise(true);
    setTimeout(() => {
      const levels = (noiseReadings.current ?? []).sort((a, b) => a - b);
      noiseReadings.current = null;
      setMeasuringNoise(false);
      // A high reading rather than the middle one, so passing noises are allowed for too.
      if (levels.length) updateListenSettings({ noiseRms: levels[Math.floor(levels.length * 0.9)] });
    }, NOISE_MS);
  }

  const tuning = checkTuning(strings);
  const silence = silenceLevel(settings);
  const reading = live.pitch === null ? null : tunerReading(live.pitch);
  const button = 'rounded-md border border-stone-300 px-3 py-2 text-sm min-h-11 disabled:opacity-50';

  return (
    <section aria-label="Microphone sensitivity" className="not-prose mb-3 w-full space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-800">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <h3 className="text-base font-semibold">Microphone sensitivity</h3>
          <p className="text-stone-600">Set it so the app hears your softest notes, but not the room.</p>
        </div>
        <button
          type="button"
          className={`${button} bg-amber-500 font-semibold text-stone-950 border-amber-500`}
          onClick={() => {
            updateListenSettings({ checked: true });
            onClose();
          }}
        >
          Done
        </button>
      </div>

      {live.dead && <DeadMicrophone />}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h4 className="font-medium">1. Stay quiet, and measure the room.</h4>
        <button type="button" className={`${button} bg-white`} disabled={measuringNoise} onClick={measureNoise}>
          {measuringNoise ? 'Measuring… stay quiet' : 'Measure the room'}
        </button>
        <span aria-live="polite" className="text-stone-600">
          {settings.noiseRms !== null && NOISE_VERDICT[noiseLevel(settings.noiseRms)]}
        </span>
      </div>

      <div className="max-w-md">
        <h4 className="mb-2 font-medium">2. Pluck a string as softly as you ever would.</h4>
        <LevelMeter level={live.level} silence={silence} />
        <p data-heard={live.loudEnough} className={`mt-1 font-medium ${live.loudEnough ? 'text-green-700' : 'text-stone-600'}`}>
          {live.loudEnough ? 'I can hear that' : 'Nothing loud enough to hear'}
        </p>
      </div>

      <div className="max-w-md">
        <h4 className="font-medium">3. Slide until only your playing turns the bar green.</h4>
        <label className="mt-1 flex items-center gap-2 text-stone-600">
          <span className="w-20 shrink-0">Hears less</span>
          <input
            type="range"
            aria-label="Sensitivity"
            className="min-h-11 min-w-0 flex-1"
            {...SENSITIVITY_RANGE}
            value={settings.sensitivityDb}
            onChange={(e) => updateListenSettings({ sensitivityDb: Number(e.target.value) })}
          />
          <span className="w-20 shrink-0 text-right">Hears more</span>
        </label>
        <p className="text-stone-600">Soft notes not heard? Slide right. Green while you’re quiet? Slide left.</p>
      </div>

      <div className="divide-y divide-stone-200 border-t border-stone-200">
        <More title="Test it on one note">
        <p className="mb-2 flex flex-wrap items-center gap-2">
          Play {target.label}, then a wrong note, and check it can tell.
          <button type="button" className={button} onClick={() => setTryIndex((i) => (i + 1) % TRY_NOTES.length)}>
            Another note
          </button>
        </p>
        <TryResult match={live.tryMatch} />
        </More>
        <More title="Check your guitar is in tune">
        <p className="mb-2 text-stone-600">Pluck each open string in turn and let it ring.</p>
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-28 text-center" aria-live="polite">
            <div className="text-3xl font-semibold tabular-nums">{reading ? reading.name : '–'}</div>
            <div className="tabular-nums text-stone-600">{reading ? `${reading.cents > 0 ? '+' : ''}${reading.cents} cents` : 'listening'}</div>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {[6, 5, 4, 3, 2, 1].map((string) => {
              const cents = strings.get(string);
              return (
                <li key={string} className="min-w-16 rounded-md border border-stone-300 bg-white px-2 py-1 text-center">
                  <div className="font-medium">{STRING_NAMES[string]}</div>
                  <div className="tabular-nums text-stone-600">{cents === undefined ? '–' : `${cents > 0 ? '+' : ''}${cents}`}</div>
                </li>
              );
            })}
          </ul>
        </div>
        {tuning && (
          <div className="mt-2 space-y-2">
            <TuningAdvice offsetCents={tuning.offsetCents} outOfTune={tuning.outOfTune} />
            <div className="flex flex-wrap items-center gap-2">
              {tuning.offsetCents !== settings.tuningCents && (
                <button type="button" className={button} onClick={() => updateListenSettings({ tuningCents: tuning.offsetCents })}>
                  Allow for this tuning ({tuning.offsetCents > 0 ? '+' : ''}
                  {tuning.offsetCents} cents)
                </button>
              )}
            </div>
          </div>
        )}
        {settings.tuningCents !== 0 && (
          <p className="mt-2 flex flex-wrap items-center gap-2">
            Listening allows for a guitar tuned {Math.abs(settings.tuningCents)} cents {settings.tuningCents < 0 ? 'flat' : 'sharp'}.
            <button type="button" className={button} onClick={() => updateListenSettings({ tuningCents: 0 })}>
              Back to standard pitch
            </button>
          </p>
        )}
        </More>
        <More title={`How strict to be: ${settings.strictness}`}>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How strict">
          {(['relaxed', 'normal', 'strict'] as const).map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={settings.strictness === level}
              className={`${button} capitalize ${settings.strictness === level ? 'border-amber-600 bg-amber-50 text-amber-900' : ''}`}
              onClick={() => updateListenSettings({ strictness: level })}
            >
              {level}
            </button>
          ))}
        </div>
        <p className="mt-1 text-stone-600">{STRICTNESS_HELP[settings.strictness]}</p>
        </More>
      </div>
    </section>
  );
}

/** Settings that most people can leave alone, folded away. */
function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-medium">▸ {title}</summary>
      <div className="pb-3">{children}</div>
    </details>
  );
}

/** Setting up the microphone on a lesson card, before Listen is first used. */
export function MicSetup() {
  const { mic, error, start, stop } = useMicrophone();
  const { checked } = useListenSettings();
  if (mic) return <MicSetupPanel mic={mic} onClose={stop} />;
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-3 p-4 text-center">
      <p className="text-lg">{checked ? 'Your microphone is set. Listen uses this everywhere.' : 'Have your guitar ready.'}</p>
      <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-500 px-5 font-semibold text-stone-950 hover:bg-amber-400" onClick={() => void start()}>
        <Mic className="size-4" aria-hidden />
        {checked ? 'Set it again' : 'Turn on the microphone'}
      </button>
      {error && <p role="alert" className="text-sm text-red-800">Couldn’t listen: {error}</p>}
    </div>
  );
}

/** Shown when the microphone is on but sends nothing at all. */
export function DeadMicrophone() {
  return (
    <p role="alert" className="mt-2 text-sm text-red-800">
      The microphone is on, but no sound is reaching this page. Reload the page and try again.
    </p>
  );
}

const NOISE_VERDICT: Record<ReturnType<typeof noiseLevel>, string> = {
  quiet: 'A quiet room: good.',
  some: 'Some background noise. If quiet notes aren’t heard, slide towards “Hears more”.',
  noisy: 'A noisy room. Listening will miss quiet notes; get closer to the microphone or turn other sound off.',
};

function LevelMeter({ level, silence }: { level: number; silence: number }) {
  // Decibels from -60 (silence) to 0 (as loud as the microphone goes), as a share of the bar.
  const share = (rmsLevel: number) => Math.min(1, Math.max(0, (20 * Math.log10(Math.max(rmsLevel, 1e-6)) + 60) / 60));
  return (
    <div className="relative h-3 w-full max-w-sm overflow-hidden rounded-full bg-stone-200" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={1} aria-valuenow={share(level)}>
      <div className={`h-full ${level >= silence ? 'bg-green-500' : 'bg-stone-400'}`} style={{ width: `${share(level) * 100}%` }} />
      <div className="absolute inset-y-0 w-0.5 bg-stone-700" style={{ left: `${share(silence) * 100}%` }} title="Quieter than this counts as silence" />
    </div>
  );
}

function TuningAdvice({ offsetCents, outOfTune }: { offsetCents: number; outOfTune: { string: number; cents: number }[] }) {
  if (outOfTune.length > 0) {
    return (
      <p className="text-amber-800">
        Tune{' '}
        {outOfTune
          .map((s) => `the ${STRING_NAMES[s.string]} string ${s.cents > 0 ? 'down' : 'up'} (${Math.abs(s.cents)} cents ${s.cents > 0 ? 'sharp' : 'flat'})`)
          .join(', ')}{' '}
        to match the others.
      </p>
    );
  }
  if (Math.abs(offsetCents) <= 10) return <p className="text-green-800">In tune.</p>;
  return (
    <p>
      In tune with itself, but {Math.abs(offsetCents)} cents {offsetCents < 0 ? 'flat' : 'sharp'} overall. That&apos;s fine for
      practising here; tune to standard pitch to play along with recordings.
    </p>
  );
}

const TRY_STYLE: Record<Exclude<Match, null> | 'none' | 'silent', { text: string; style: string }> = {
  exact: { text: 'Got it', style: 'border-green-600 bg-green-100 text-green-900' },
  near: { text: 'Nearly', style: 'border-blue-600 bg-blue-100 text-blue-900' },
  none: { text: 'That’s not it', style: 'border-red-600 bg-red-100 text-red-900' },
  silent: { text: 'Waiting for a note…', style: 'border-stone-300 bg-white text-stone-600' },
};

function TryResult({ match }: { match: Live['tryMatch'] }) {
  const { text, style } = TRY_STYLE[match ?? 'none'];
  return (
    <p aria-live="polite" data-try={match ?? 'none'} className={`inline-block rounded-md border-2 px-3 py-1.5 font-medium ${style}`}>
      {text}
    </p>
  );
}
