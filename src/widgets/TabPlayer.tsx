'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Mic, Minimize2, RotateCw, SlidersHorizontal } from 'lucide-react';
import { checkTex } from '@/music/tex';
import type { Grade } from '@/music/listen';
import { createApi, fullScreenScale, INLINE_SCALE, noteBoxes, type AlphaTabApi, type NoteBox } from './alphatab';
import { countInBar, watchCountIn, type CountInBar, type CountInClick } from './count-in';
import { COUNT_IN_WIDTH, CountInStaff } from './CountInStaff';
import { followCursor } from './follow-cursor';
import { downloadSound, giveSound, guitarSound } from './guitar-sounds';
import { GuitarSoundSelect } from './GuitarSoundSelect';
import { useFullScreen } from './full-screen';
import { ListenSession, openMicrophone, type ListenResults } from './listen-session';
import { getListenSettings } from './listen-settings';
import { playPause, releaseAudio, type Guitar } from './playback';
import { SoundCheck } from './SoundCheck';

interface Props {
  tex: string;
  title?: string;
  /** Starting speed as a percentage of the written tempo. */
  speed?: number;
  loop?: boolean;
  /** An ear-training exercise whose tab is the answer: printouts replace it with a pointer to the app. */
  listenOnly?: boolean;
  /** Also draw standard notation above the tab, for lessons on reading music. */
  notation?: boolean;
}

/**
 * Shows tab for an exercise as one line and plays it, scrolling so the notes
 * coming up are always in view. Controls: play/pause, speed, loop, metronome, count-in and which
 * guitar it plays on.
 *
 * Listen mode mutes the player and listens through the microphone instead:
 * the learner plays along with the cursor and each note lights up green
 * (got it), blue (nearly, or not clearly heard) or red (missed). A sound
 * check, offered the first time, fits listening to the room and guitar.
 *
 * Full screen fills the screen with big tab, for reading from a phone, tablet
 * or laptop a few feet away while playing.
 */
export function TabPlayer({ tex, title, speed = 100, loop = false, notation = false }: Props) {
  const frame = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const texError = useMemo(() => checkTex(tex), [tex]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const error = texError ?? loadError;
  const [tabReady, setTabReady] = useState(false);
  const chosenSound = guitarSound.use();
  /** The latest guitar to finish downloading; the player gets it when it next plays. */
  const [guitar, setGuitar] = useState<Guitar | null>(null);
  const [soundError, setSoundError] = useState<string | null>(null);
  const ready = tabReady && guitar !== null;
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(speed);
  const [looping, setLooping] = useState(loop);
  const [metronome, setMetronome] = useState(false);
  const [countIn, setCountIn] = useState(true);
  /** The empty bar before the start of the tab. */
  const [leadIn, setLeadIn] = useState<CountInBar | null>(null);
  /** Set during a count-in, with its bar (which is mid-tab if that's where playing starts) and latest click. */
  const [counting, setCounting] = useState<{ bar: CountInBar | null; click: CountInClick | null } | null>(null);
  const [fullScreen, setFullScreen] = useFullScreen(frame);
  const [zoom, setZoom] = useState(INLINE_SCALE);
  const session = useRef<ListenSession | null>(null);
  const [listening, setListening] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const [results, setResults] = useState<ListenResults | null>(null);
  const [boxes, setBoxes] = useState<NoteBox[]>([]);
  const [soundCheck, setSoundCheck] = useState(false);

  useEffect(() => {
    if (error || !host.current) return;
    let cancelled = false;
    let stopFollowing = () => {};
    let stopWatching = () => {};
    // Each run draws into its own element, so a torn-down player can't wipe a newer one's drawing.
    const surface = document.createElement('div');
    host.current.appendChild(surface);
    createApi(surface, { showTab: true, notation, audioLater: true }).then((a) => {
      if (cancelled) return a.destroy();
      api.current = a;
      a.error.on((e) => setLoadError(e.message));
      a.playerStateChanged.on((e) => {
        setPlaying(e.state === 1);
        // Playing the tab is the end of a sound check.
        if (e.state === 1) setSoundCheck(false);
      });
      a.postRenderFinished.on(() => {
        setBoxes(noteBoxes(a));
        setLeadIn(countInBar(a, 0));
        setTabReady(true);
      });
      stopWatching = watchCountIn(a, {
        onStart: (bar) => setCounting({ bar, click: null }),
        onClick: (click) => setCounting((c) => c && { ...c, click }),
        onEnd: () => setCounting(null),
      });
      if (scroller.current) stopFollowing = followCursor(a, scroller.current);
      a.tex(tex);
    }, (e: unknown) => {
      if (!cancelled) setLoadError(`the player failed to load (${e instanceof Error ? e.message : String(e)})`);
    });
    return () => {
      cancelled = true;
      stopListening();
      stopFollowing();
      stopWatching();
      setCounting(null);
      if (api.current) {
        releaseAudio(api.current);
        api.current.destroy();
      }
      api.current = null;
      surface.remove();
    };
  }, [tex, texError, notation]);

  useEffect(() => {
    const a = api.current;
    if (!a) return;
    a.playbackSpeed = pct / 100;
    a.isLooping = looping;
    a.metronomeVolume = metronome ? 1 : 0;
    a.countInVolume = countIn ? 1 : 0;
  }, [pct, looping, metronome, countIn, ready]);

  useEffect(() => {
    let cancelled = false;
    setSoundError(null);
    downloadSound(chosenSound).then((recordings) => {
      if (cancelled) return;
      setGuitar({ sound: chosenSound, recordings });
      const a = api.current;
      if (a?.playerState === 1) giveSound(a, chosenSound, recordings);
    }, (e: unknown) => {
      if (!cancelled) setSoundError(e instanceof Error ? e.message : String(e));
    });
    return () => {
      cancelled = true;
    };
  }, [chosenSound]);

  const scale = fullScreen ? zoom : INLINE_SCALE;
  useEffect(() => {
    const a = api.current;
    if (!a || a.settings.display.scale === scale) return;
    a.settings.display.scale = scale;
    a.updateSettings();
    a.render();
  }, [scale, ready]);

  function togglePlaying() {
    if (!api.current || !guitar) return;
    void playPause(api.current, guitar, {
      // While listening, the learner makes the notes, so the tab is silent.
      muted: session.current !== null,
      onTaken: () => {
        setPlaying(false);
        stopListening();
      },
    });
  }

  function stopListening() {
    session.current?.close();
    session.current = null;
    setListening(false);
    setSoundCheck(false);
    setResults(null);
  }

  function openSoundCheck() {
    // The sound check listens for single notes, so the tab mustn't be running.
    api.current?.stop();
    setSoundCheck(true);
  }

  async function toggleListening() {
    const a = api.current;
    if (!a?.score) return;
    if (session.current) {
      stopListening();
      a.changeTrackMute(a.score.tracks, false);
      return;
    }
    setListenError(null);
    a.stop();
    try {
      const mic = await openMicrophone();
      // The player was torn down (new tab, or the page left) while the browser asked for the microphone.
      if (api.current !== a) return mic.close();
      session.current = new ListenSession(a, mic, setResults);
    } catch (e) {
      const denied = e instanceof DOMException && e.name === 'NotAllowedError';
      setListenError(denied ? 'the microphone is blocked — allow it in your browser’s site settings' : e instanceof Error ? e.message : String(e));
      return;
    }
    // With the notes silent, the click is what keeps you in time.
    setMetronome(true);
    setListening(true);
    if (!getListenSettings().checked) openSoundCheck();
  }

  function openFullScreen() {
    setZoom(fullScreenScale(window.innerWidth, window.innerHeight));
    setFullScreen(true);
  }

  if (error) {
    return (
      <div role="alert" className="my-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        This exercise couldn&apos;t be read: {error}
      </div>
    );
  }

  const countInWidth = COUNT_IN_WIDTH * (scale / INLINE_SCALE);
  const countInAt = counting?.bar ?? (countIn ? leadIn : null);
  const toggle = 'rounded-md border px-3 py-2 text-sm min-h-11';
  const on = 'border-amber-600 bg-amber-50 text-amber-900';
  const off = 'border-stone-300 text-stone-600';
  const frameStyle = fullScreen
    ? // Not `inset-0`: on a phone that reaches behind the browser's own bars. On a short screen (a phone on its side)
      // the controls go at the bottom, because Safari takes taps along the top edge to bring its bars back.
      'fixed inset-x-0 top-0 z-50 m-0 flex h-dvh flex-col bg-white p-3 sm:p-4 short:flex-col-reverse short:pt-1 short:pb-4'
    : 'my-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm';

  return (
    <figure ref={frame} className={frameStyle}>
      <div className={fullScreen ? 'flex shrink-0 flex-wrap items-center gap-x-2 short:mt-1 short:flex-nowrap' : ''}>
        {title && <figcaption className={`mb-2 font-medium ${fullScreen ? 'min-w-0 flex-1 truncate short:hidden' : ''}`}>{title}</figcaption>}
        {fullScreen && (
          // The way out stays in one fixed place: iPhones have no Escape key or browser full screen to leave.
          <button
            type="button"
            className={`${toggle} ${off} mb-2 ml-auto flex shrink-0 items-center gap-1.5 bg-white short:order-last short:mb-0`}
            aria-label="Exit full screen"
            onClick={() => setFullScreen(false)}
          >
            <Minimize2 className="size-4" aria-hidden />
            <span className="short:hidden">Exit full screen</span>
            <span className="hidden short:inline">Exit</span>
          </button>
        )}
        {/* Full screen keeps the controls to one row, scrolling sideways on a phone, to leave the screen to the tab. */}
        <div className={`mb-3 flex items-center gap-2 ${fullScreen ? 'w-full min-w-0 overflow-x-auto whitespace-nowrap short:mb-0 short:w-auto short:flex-1 [&>*]:shrink-0' : 'flex-wrap'}`}>
          <button
            type="button"
            className="min-h-11 min-w-24 rounded-full bg-amber-500 px-5 py-2 font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
            disabled={!ready}
            onClick={togglePlaying}
          >
            {!ready ? 'Loading sound…' : playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className={toggle} onClick={() => api.current?.stop()} disabled={!ready}>
            Stop
          </button>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            Speed
            <input type="range" min={40} max={200} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} />
            <span className="w-12 tabular-nums">{pct}%</span>
          </label>
          <button type="button" className={`${toggle} ${looping ? on : off}`} aria-pressed={looping} onClick={() => setLooping(!looping)}>
            Loop
          </button>
          <button type="button" className={`${toggle} ${metronome ? on : off}`} aria-pressed={metronome} onClick={() => setMetronome(!metronome)}>
            Metronome
          </button>
          <button type="button" className={`${toggle} ${countIn ? on : off}`} aria-pressed={countIn} onClick={() => setCountIn(!countIn)}>
            Count-in
          </button>
          <GuitarSoundSelect className={`${toggle} ${off} bg-white`} />
          <button
            type="button"
            className={`${toggle} ${listening ? on : off} flex items-center gap-1.5`}
            aria-pressed={listening}
            disabled={!ready}
            title="Mute the tab and listen to you play it"
            onClick={() => void toggleListening()}
          >
            <Mic className="size-4" aria-hidden />
            Listen
          </button>
          {listening && !soundCheck && (
            <button type="button" className={`${toggle} ${off} flex items-center gap-1.5`} onClick={openSoundCheck}>
              <SlidersHorizontal className="size-4" aria-hidden />
              Sound check
            </button>
          )}
          {fullScreen ? (
            <div className="flex items-center gap-1" role="group" aria-label="Tab size">
              <button type="button" className={`${toggle} ${off}`} aria-label="Smaller tab" onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))}>
                A−
              </button>
              <button type="button" className={`${toggle} ${off}`} aria-label="Bigger tab" onClick={() => setZoom((z) => Math.min(4, z + 0.2))}>
                A+
              </button>
            </div>
          ) : (
            <button type="button" className={`${toggle} ${off} ml-auto flex items-center gap-1.5`} onClick={openFullScreen}>
              <Maximize2 className="size-4" aria-hidden />
              Full screen
            </button>
          )}
        </div>
      </div>
      {/* Everything but the controls scrolls in full screen, so a small screen can reach all of it. */}
      <div className={fullScreen ? 'flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain' : ''}>
        {soundError && (
          <p role="alert" className="mb-2 text-sm text-red-800">
            Couldn&apos;t load this guitar: {soundError}
          </p>
        )}
        {listenError && (
          <p role="alert" className="mb-2 text-sm text-red-800">
            Couldn&apos;t listen: {listenError}
          </p>
        )}
        {soundCheck && session.current && <SoundCheck mic={session.current.mic} onClose={() => setSoundCheck(false)} />}
        {listening && !soundCheck && <ListenStatus results={results} />}
        {fullScreen && (
          <p className="mb-2 hidden items-center gap-2 text-sm text-stone-600 max-sm:portrait:flex">
            <RotateCw className="size-4 shrink-0" aria-hidden />
            Turn your phone sideways to see more of the tab at once.
          </p>
        )}
        <div ref={scroller} className={`overflow-x-auto ${fullScreen ? 'my-auto shrink-0' : ''}`}>
          {/* The margin is room for the count-in's empty bar. */}
          <div className="relative" data-counting-in={counting ? true : undefined} style={{ marginLeft: countIn && leadIn ? Math.max(0, countInWidth - leadIn.endX) : 0 }}>
            <div ref={host} />
            {countInAt && <CountInStaff bar={countInAt} width={countInWidth} counting={counting !== null} click={counting?.click ?? null} />}
            {results && <GradeMarks boxes={boxes} results={results} />}
          </div>
        </div>
      </div>
    </figure>
  );
}

const GRADE_STYLE: Record<Grade, string> = {
  hit: 'border-green-600 bg-green-500/35',
  close: 'border-blue-600 bg-blue-400/35',
  miss: 'border-red-600 bg-red-500/35',
};

/** Coloured rings over each graded note, drawn on top of alphaTab's drawing. Last run's grades show faded. */
function GradeMarks({ boxes, results }: { boxes: NoteBox[]; results: ListenResults }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {boxes.map((b, i) => {
        const current = results.grades.get(b.id);
        const grade = current ?? results.previous.get(b.id);
        if (!grade) return null;
        const pad = 3;
        return (
          <div
            key={`${b.id}-${i}`}
            data-grade={current}
            className={`absolute rounded-md border-2 ${GRADE_STYLE[grade]} ${current ? '' : 'opacity-35'}`}
            style={{ left: b.x - pad, top: b.y - pad, width: b.w + 2 * pad, height: b.h + 2 * pad }}
          />
        );
      })}
    </div>
  );
}

function ListenStatus({ results }: { results: ListenResults | null }) {
  const last = results?.lastRun;
  return (
    <p className="mb-2 text-sm text-stone-700" aria-live="polite">
      Listening — press Play and play along with the cursor.{' '}
      <span className="whitespace-nowrap">
        <span className="font-medium text-green-700">Green</span>: got it,{' '}
        <span className="font-medium text-blue-700">blue</span>: nearly,{' '}
        <span className="font-medium text-red-700">red</span>: missed.
      </span>
      {last && (
        <span className="ml-1 font-medium">
          Last time: {last.hit} right, {last.close} nearly, {last.miss} missed.
        </span>
      )}
    </p>
  );
}
