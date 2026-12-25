'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Maximize2, Mic, Minimize2, RotateCw, SlidersHorizontal } from 'lucide-react';
import { handText, obviousHand } from '@/music/hand';
import { checkTex } from '@/music/tex';
import type { Grade } from '@/music/listen';
import { useCardSlot } from '@/lesson/card-slot';
import { CardTabControls } from './CardTabControls';
import { cardScale, changesLoudness, createApi, fullScreenScale, INLINE_SCALE, loadTab, noteBoxes, type AlphaTabApi, type NoteBox } from './alphatab';
import { countInBeats, countInTicks, endTick, playFrom } from './count-in';
import { CountInPanel } from './CountInPanel';
import { downloadSound, giveSound, guitarSound } from './guitar-sounds';
import { GuitarSoundSelect } from './GuitarSoundSelect';
import { useFullScreen } from './full-screen';
import { ListenSession, microphoneProblem, openMicrophone, type ListenResults } from './listen-session';
import { getListenSettings } from './listen-settings';
import { LoopPanel } from './LoopPanel';
import { MicSetupPanel } from './MicSetup';
import { playPause, releaseAudio, type Guitar } from './playback';
import { useScreenAwake } from './screen-awake';
import { cursorPath, runCursor, type CursorPath, type RunningCursor } from './steady-cursor';
import { tabZoom } from './tab-zoom';

interface Props {
  tex: string;
  title?: string;
  /** How the fretting hand plays it, such as "chord" or "fret 5" (see src/music/hand.ts). Not needed for plain strums and open strings. */
  hand?: string;
  /** Starting speed as a percentage of the written tempo. */
  speed?: number;
  loop?: boolean;
  /** An ear-training exercise whose tab is the answer: it's covered until the learner asks, and printouts leave it out. */
  listenOnly?: boolean;
  /** Chords to improvise over: there's nothing to play along with note for note, so Listen isn't offered. */
  backing?: boolean;
  /** Also draw standard notation above the tab, for lessons on reading music. */
  notation?: boolean;
  /** Called each time the learner plays it right through with Listen on: how the notes went, and the speed as a percentage. */
  onRun?: (tally: Record<Grade, number>, speed: number) => void;
}

/**
 * Shows tab for an exercise as one line and plays it, scrolling so the notes
 * coming up are always in view. Controls: play/pause, speed, loop, metronome, count-in and which
 * guitar it plays on.
 *
 * Listen mode mutes the player and listens through the microphone instead:
 * the learner plays along with the cursor and each note lights up green
 * (got it), blue (nearly, or not clearly heard) or red (missed). Setting the
 * microphone's sensitivity, offered the first time, fits it to the room and guitar.
 *
 * On a lesson card the tab has the screen to itself, sized to fit, and its
 * controls go in the bar at the bottom.
 *
 * Elsewhere, full screen fills the screen with big tab, for reading from a phone, tablet
 * or laptop a few feet away while playing.
 */
export function TabPlayer({ tex, title, hand, speed = 100, loop = false, listenOnly = false, backing = false, notation = false, onRun }: Props) {
  const frame = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const api = useRef<AlphaTabApi | null>(null);
  const texError = useMemo(() => checkTex(tex), [tex]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const error = texError ?? loadError;
  const [tabReady, setTabReady] = useState(false);
  const chosenSound = guitarSound.use();
  /** The latest guitar to finish downloading; the player gets it when it next plays. */
  const [guitar, setGuitar] = useState<Guitar | null>(null);
  const [soundError, setSoundError] = useState<string | null>(null);
  /** Set when the sound stopped working: 'again' if it already had, and new audio didn't fix it. */
  const [stuck, setStuck] = useState<'once' | 'again' | null>(null);
  const ready = tabReady && guitar !== null;
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(speed);
  const [looping, setLooping] = useState(loop);
  const [covered, setCovered] = useState(listenOnly);
  // Listen grades what's played against the tab, so it needs one to follow.
  const canListen = !backing && !covered;
  const [metronome, setMetronome] = useState(false);
  const [countIn, setCountIn] = useState(true);
  /** Where the notes are drawn, for the cursor to follow. */
  const [path, setPath] = useState<CursorPath | null>(null);
  const latestPath = useRef<CursorPath | null>(null);
  /** The beat of the count-in being clicked, from 0. */
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const runningCursor = useRef<RunningCursor | null>(null);
  const latestCountIn = useRef(countIn);
  const [fullScreen, setFullScreen] = useFullScreen(frame);
  const [zoom, setZoom] = useState(INLINE_SCALE);
  const session = useRef<ListenSession | null>(null);
  const [listening, setListening] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const [results, setResults] = useState<ListenResults | null>(null);
  const [boxes, setBoxes] = useState<NoteBox[]>([]);
  const [micSetup, setMicSetup] = useState(false);
  useScreenAwake(playing || listening || fullScreen);
  const cardSlot = useCardSlot();
  const onCard = cardSlot !== undefined;
  const cardZoom = tabZoom.use();
  /** How big tab fits the card, before the learner's zoom. Null until measured. */
  const [fitted, setFitted] = useState<number | null>(null);

  useEffect(() => {
    const el = frame.current;
    if (!onCard || !el) return;
    const observer = new ResizeObserver(() => setFitted(cardScale(el.clientWidth, el.clientHeight)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [onCard]);

  useEffect(() => {
    if (error || !host.current) return;
    let cancelled = false;
    let stopCursor = () => {};
    // Each run draws into its own element, so a torn-down player can't wipe a newer one's drawing.
    const surface = document.createElement('div');
    host.current.appendChild(surface);
    createApi(surface, { showTab: true, notation, loudness: changesLoudness(tex), audioLater: true }).then((a) => {
      if (cancelled) return a.destroy();
      api.current = a;
      a.error.on((e) => setLoadError(e.message));
      a.playerStateChanged.on((e) => {
        setPlaying(e.state === 1);
        // Playing the tab is the end of setting up the microphone.
        if (e.state === 1) setMicSetup(false);
      });
      a.postRenderFinished.on(() => {
        setBoxes(noteBoxes(a));
        latestPath.current = cursorPath(a);
        setPath(latestPath.current);
        setTabReady(true);
      });
      if (scroller.current && cursor.current) {
        const running = runCursor(a, {
          cursor: cursor.current,
          scroller: scroller.current,
          path: () => latestPath.current,
          // Before the first note, wait where Play starts, so the cursor doesn't jump there.
          restAt: (tick) => {
            const musicStart = a.score ? countInTicks(a.score) : 0;
            // alphaTab's ticks can be a hair out, from being turned into milliseconds and back.
            return tick > musicStart + 1 ? tick : latestCountIn.current ? 0 : musicStart;
          },
          onMove: (tick, moving) => {
            const beat = moving && a.score ? countInBeats(a.score).findLastIndex((start) => start <= tick) : -1;
            setCountInBeat(beat >= 0 && a.score && tick < countInTicks(a.score) ? beat : null);
          },
        });
        runningCursor.current = running;
        stopCursor = running.stop;
      }
      void loadTab(a, tex);
    }, (e: unknown) => {
      if (!cancelled) setLoadError(`the player failed to load (${e instanceof Error ? e.message : String(e)})`);
    });
    return () => {
      cancelled = true;
      stopListening();
      stopCursor();
      setCountInBeat(null);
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
  }, [pct, looping, metronome, ready]);

  const lastRun = results?.lastRun;
  useEffect(() => {
    if (lastRun) onRun?.(lastRun, pct);
  }, [lastRun]);

  useEffect(() => {
    latestCountIn.current = countIn;
    runningCursor.current?.redraw();
  }, [path, countIn]);

  useEffect(() => {
    let cancelled = false;
    setSoundError(null);
    downloadSound(chosenSound).then((recordings) => {
      if (cancelled) return;
      setGuitar({ sound: chosenSound, recordings });
      const a = api.current;
      if (a?.playerState !== 1) return;
      // Start again from the top, with the count-in.
      a.stop();
      giveSound(a, chosenSound, recordings);
      moveTo(0);
      a.play();
    }, (e: unknown) => {
      if (!cancelled) setSoundError(e instanceof Error ? e.message : String(e));
    });
    return () => {
      cancelled = true;
    };
  }, [chosenSound]);

  const scale = onCard ? Math.round((fitted ?? INLINE_SCALE) * cardZoom * 100) / 100 : fullScreen ? zoom : INLINE_SCALE;
  useEffect(() => {
    const a = api.current;
    if (!a || a.settings.display.scale === scale) return;
    a.settings.display.scale = scale;
    a.updateSettings();
    a.render();
  }, [scale, ready]);

  function togglePlaying() {
    if (!api.current || !guitar) return;
    setStuck(null);
    void playPause(api.current, guitar, {
      // While listening, the learner makes the notes, so the tab is silent.
      muted: session.current !== null,
      moveTo: (tick) => moveTo(tick),
      onTaken: () => {
        setPlaying(false);
        stopListening();
      },
      onStuck: (again) => setStuck(again ? 'again' : 'once'),
    });
  }

  /** Gets the player ready to carry on from `tick`. */
  function moveTo(tick: number) {
    const a = api.current;
    if (!a?.score) return;
    const musicStart = countInTicks(a.score);
    // Loops and stops at the start of the notes, not the count-in.
    if (!a.playbackRange) a.playbackRange = { startTick: musicStart, endTick: endTick(a.score) };
    const from = playFrom(tick, countIn, musicStart);
    a.tickPosition = from;
    runningCursor.current?.place(from);
  }

  function stopListening() {
    const closing = session.current;
    // Forgotten first: closing the microphone stops the player, which ends up back here.
    session.current = null;
    closing?.close();
    setListening(false);
    setMicSetup(false);
    setResults(null);
  }

  function openMicSetup() {
    // It listens for single notes, so the tab mustn't be running.
    api.current?.stop();
    setMicSetup(true);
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
      // Drawn at once, so going back to the start never shows the last run's marks there.
      session.current = new ListenSession(a, mic, (latest) => flushSync(() => setResults(latest)));
    } catch (e) {
      setListenError(microphoneProblem(e));
      return;
    }
    // With the notes silent, the click is what keeps you in time.
    setMetronome(true);
    setListening(true);
    if (!getListenSettings().checked) openMicSetup();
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

  const alerts = (
    <>
      {soundError && (
        <p role="alert" className="mb-2 text-sm text-red-800">
          Couldn&apos;t load this guitar: {soundError}
        </p>
      )}
      {stuck && (
        <p role="alert" className="mb-2 text-sm text-red-800">
          {stuck === 'once' ? 'The sound stopped working. Press Play to start it again.' : 'The sound still isn’t working. Reload the page to fix it.'}
        </p>
      )}
      {listenError && (
        <p role="alert" className="mb-2 text-sm text-red-800">
          Couldn&apos;t listen: {listenError}
        </p>
      )}
      {micSetup && session.current && <MicSetupPanel mic={session.current.mic} onClose={() => setMicSetup(false)} />}
      {listening && !micSetup && <ListenStatus results={results} />}
    </>
  );
  const score = api.current?.score;
  const howToHold = covered ? null : handText(hand ?? obviousHand(tex) ?? '');
  const tab = (
    <div className={`relative isolate ${onCard || fullScreen ? 'my-auto shrink-0' : ''}`}>
      {howToHold && <p data-hand className="mb-1 text-sm font-medium text-amber-800">{howToHold}</p>}
      {covered && (
        <div className="absolute inset-0 flex items-center justify-center">
          <button type="button" className="min-h-11 rounded-full bg-white px-5 font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100" onClick={() => setCovered(false)}>
            Show the tab
          </button>
        </div>
      )}
      {/* Hidden rather than removed, because the player plays what's drawn. */}
      <div ref={scroller} className={`overflow-x-auto ${covered ? 'invisible' : ''}`}>
        <div className="relative">
          <div ref={host} />
          {path && score && <CountInPanel path={path} beats={countInBeats(score)} current={countInBeat} on={countIn} />}
          {path && <LoopPanel path={path} looping={looping} />}
          <div ref={cursor} data-cursor aria-hidden className="pointer-events-none absolute left-0 z-20 w-[3px] bg-amber-600/85" style={path ? { top: path.y, height: path.h } : undefined} />
          {results && <GradeMarks boxes={boxes} results={results} />}
        </div>
      </div>
    </div>
  );

  if (onCard) {
    return (
      <figure ref={frame} data-tab aria-label={title} className="flex size-full min-h-0 flex-col overflow-y-auto px-4 pt-2">
        {alerts}
        {tab}
        {cardSlot &&
          createPortal(
            <CardTabControls
              ready={ready}
              playing={playing}
              onPlayPause={togglePlaying}
              onRestart={() => api.current?.stop()}
              speed={pct}
              onSpeed={setPct}
              listening={listening}
              onListen={canListen ? () => void toggleListening() : undefined}
              onMicSetup={openMicSetup}
              toggles={[
                { label: 'Loop', on: looping, set: setLooping },
                { label: 'Metronome', on: metronome, set: setMetronome },
                { label: 'Count-in', on: countIn, set: setCountIn },
              ]}
            />,
            cardSlot,
          )}
      </figure>
    );
  }

  const toggle = 'rounded-md border px-3 py-2 text-sm min-h-11';
  const on = 'border-amber-600 bg-amber-50 text-amber-900';
  const off = 'border-stone-300 text-stone-600';
  const frameStyle = fullScreen
    ? // Not `inset-0`: on a phone that reaches behind the browser's own bars. On a short screen (a phone on its side)
      // the controls go at the bottom, because Safari takes taps along the top edge to bring its bars back.
      'fixed inset-x-0 top-0 z-50 m-0! flex h-dvh flex-col bg-white p-3 sm:p-4 short:flex-col-reverse short:pt-1 short:pb-4'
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
          {canListen && (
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
          )}
          {listening && !micSetup && (
            <button type="button" className={`${toggle} ${off} flex items-center gap-1.5`} onClick={openMicSetup}>
              <SlidersHorizontal className="size-4" aria-hidden />
              Mic sensitivity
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
        {alerts}
        {fullScreen && (
          <p className="mb-2 hidden items-center gap-2 text-sm text-stone-600 max-sm:portrait:flex">
            <RotateCw className="size-4 shrink-0" aria-hidden />
            Turn your phone sideways to see more of the tab at once.
          </p>
        )}
        {tab}
      </div>
    </figure>
  );
}

const GRADE_STYLE: Record<Grade, string> = {
  hit: 'border-green-600 bg-green-500/35',
  close: 'border-blue-600 bg-blue-400/35',
  miss: 'border-red-600 bg-red-500/35',
};

/** Coloured rings over each note graded so far this run, drawn on top of alphaTab's drawing. */
function GradeMarks({ boxes, results }: { boxes: NoteBox[]; results: ListenResults }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {boxes.map((b, i) => {
        const grade = results.grades.get(b.id);
        if (!grade) return null;
        const pad = 3;
        return (
          <div
            key={`${b.id}-${i}`}
            data-grade={grade}
            className={`absolute rounded-md border-2 ${GRADE_STYLE[grade]}`}
            style={{ left: b.x - pad, top: b.y - pad, width: b.w + 2 * pad, height: b.h + 2 * pad }}
          />
        );
      })}
    </div>
  );
}

/** How to use Listen, until there are notes to count; then how many were right so far, and the last time through. */
function ListenStatus({ results }: { results: ListenResults | null }) {
  const last = results?.lastRun;
  const right = results?.soFar.hit ?? 0;
  const graded = results ? results.grades.size : 0;
  return (
    <div className="mb-2 flex flex-wrap items-baseline gap-x-4 text-sm text-stone-700">
      {graded > 0 || last ? (
        <p data-running-count>
          <span className="text-2xl font-semibold text-green-700 tabular-nums short:text-lg">{right}</span> {graded > 0 ? `of ${graded} right` : 'right so far'}
        </p>
      ) : (
        <p>
          Listening — press Play and play along with the cursor.{' '}
          <span className="whitespace-nowrap">
            <span className="font-medium text-green-700">Green</span>: got it,{' '}
            <span className="font-medium text-blue-700">blue</span>: nearly,{' '}
            <span className="font-medium text-red-700">red</span>: missed.
          </span>
        </p>
      )}
      {/* Only this is read out: the running count changes with every note. */}
      <p aria-live="polite" className="font-medium">
        {last && `Last time: ${last.hit} right, ${last.close} nearly, ${last.miss} missed.`}
      </p>
    </div>
  );
}
