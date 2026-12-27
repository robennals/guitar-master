'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Maximize2, Minimize2, RotateCw } from 'lucide-react';
import type { SungWord } from '@/content/song-words';
import { handText, obviousHand } from '@/music/hand';
import { checkTex } from '@/music/tex';
import type { Grade } from '@/music/listen';
import { useCardSlot } from '@/lesson/card-slot';
import { cardScale, changesLoudness, createApi, fullScreenScale, FIRST_SCALE, inlineScale, loadTab, noteBoxes, type AlphaTabApi, type NoteBox } from './alphatab';
import { countInBeats, countInTicks, endTick, playFrom } from './count-in';
import { CountInPanel } from './CountInPanel';
import { downloadSound, giveSound, guitarSound } from './guitar-sounds';
import { useFullScreen } from './full-screen';
import { ListenSession, microphoneProblem, openMicrophone, type ListenResults } from './listen-session';
import { getListenSettings } from './listen-settings';
import { LoopPanel } from './LoopPanel';
import { MicSetupPanel } from './MicSetup';
import { playPause, releaseAudio, rewind, type Guitar } from './playback';
import { practiceSettings, updatePracticeSettings } from './practice-settings';
import { useScreenAwake } from './screen-awake';
import { SongWords } from './SongWords';
import { cursorPath, runCursor, type CursorPath, type RunningCursor } from './steady-cursor';
import { TabControls } from './TabControls';
import { tabZoom } from './tab-zoom';

interface Props {
  tex: string;
  title?: string;
  /** How the fretting hand plays it, such as "chord" or "fret 5" (see src/music/hand.ts). Not needed for plain strums and open strings. */
  hand?: string;
  /** Starting speed as a percentage of the written tempo. */
  speed?: number;
  /** Whether it loops, unless the learner has chosen for themselves. */
  loop?: boolean;
  /** An ear-training exercise whose tab is the answer: it's covered until the learner asks, and printouts leave it out. */
  listenOnly?: boolean;
  /** Chords to improvise over: there's nothing to play along with note for note, so Listen isn't offered. */
  backing?: boolean;
  /** Also draw standard notation above the tab, for lessons on reading music. */
  notation?: boolean;
  /** What's sung to it, shown under the tab. */
  words?: SungWord[];
  /** Called each time the learner plays it right through with Listen on: how the notes went, and the speed as a percentage. */
  onRun?: (tally: Record<Grade, number>, speed: number) => void;
}

/**
 * Shows tab for an exercise as one line and plays it, scrolling so the notes
 * coming up are always in view. Its controls are Play and Options. What's chosen there,
 * other than the speed, goes for every player and is remembered.
 *
 * Listen mode mutes the player and listens through the microphone instead:
 * the learner plays along with the cursor and each note lights up green
 * (got it), blue (nearly, or not clearly heard) or red (missed). Setting the
 * microphone's sensitivity, offered the first time, fits it to the room and guitar.
 *
 * On a lesson card the tab has the screen to itself, sized to fit, and its
 * controls go in the bar at the bottom.
 *
 * Elsewhere, full screen fills the screen with tab as big as fits, for reading from a phone,
 * tablet or laptop a few feet away while playing. On a phone held sideways, where height is
 * what's short, the controls go down the side.
 */
export function TabPlayer({ tex, title, hand, speed = 100, loop = false, listenOnly = false, backing = false, notation = false, words = [], onRun }: Props) {
  const frame = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  /** The tab and its words. */
  const music = useRef<HTMLDivElement>(null);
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
  const settings = practiceSettings.use();
  const looping = settings.loop ?? loop;
  const { countIn } = settings;
  const [covered, setCovered] = useState(listenOnly);
  // Listen grades what's played against the tab, so it needs one to follow.
  const canListen = !backing && !covered;
  const listenOn = settings.listen && canListen;
  // With the notes silent, the click is what keeps you in time.
  const metronome = settings.metronome ?? listenOn;
  /** Where the notes are drawn, for the cursor to follow. */
  const [path, setPath] = useState<CursorPath | null>(null);
  const latestPath = useRef<CursorPath | null>(null);
  /** The scale `path` is at. */
  const [drawnScale, setDrawnScale] = useState(FIRST_SCALE);
  /** The beat of the count-in being clicked, from 0. */
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const runningCursor = useRef<RunningCursor | null>(null);
  const latestCountIn = useRef(countIn);
  const [fullScreen, setFullScreen] = useFullScreen(frame);
  const session = useRef<ListenSession | null>(null);
  const openingMic = useRef(false);
  /** Whether the microphone is open. With Listen on, that's from the first Play until something else plays. */
  const [listening, setListening] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const [results, setResults] = useState<ListenResults | null>(null);
  const [boxes, setBoxes] = useState<NoteBox[]>([]);
  const [micSetup, setMicSetup] = useState(false);
  useScreenAwake(playing || listening || fullScreen);
  const cardSlot = useCardSlot();
  const onCard = cardSlot !== undefined;
  const zoom = tabZoom.use();
  /** The space the tab can fill. Null until measured. */
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);
  /** How tall the tab and its words are before scaling. Null until drawn. */
  const [unscaledHeight, setUnscaledHeight] = useState<number | null>(null);
  const measureSpace = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => setSpace({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
        setDrawnScale(a.settings.display.scale);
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

  useEffect(() => {
    if (!path || !music.current) return;
    const height = music.current.offsetHeight / drawnScale;
    // Pixels are whole, so this comes out a little different at each scale. Taking that in would change the scale again, for ever.
    setUnscaledHeight((before) => (before !== null && Math.abs(height - before) < 3 ? before : height));
  }, [path, drawnScale]);

  function fittedScale(): number {
    if (!space) return FIRST_SCALE;
    if (onCard) return cardScale(space.width, space.height);
    return fullScreen ? fullScreenScale(space.width, space.height, unscaledHeight) : inlineScale(space.width);
  }
  const scale = Math.round(fittedScale() * zoom * 100) / 100;
  useEffect(() => {
    const a = api.current;
    if (!a || a.settings.display.scale === scale) return;
    a.settings.display.scale = scale;
    a.updateSettings();
    a.render();
  }, [scale, ready]);

  async function togglePlaying() {
    const a = api.current;
    if (!a || !guitar || openingMic.current) return;
    setStuck(null);
    if (a.playerState !== 1 && listenOn && !session.current) {
      const canPlay = await startListening();
      if (!canPlay) return;
    }
    void playPause(a, guitar, {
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

  function backToStart() {
    const a = api.current;
    if (!a?.score) return;
    rewind(a);
    runningCursor.current?.place(countIn ? 0 : countInTicks(a.score));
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
    backToStart();
    setMicSetup(true);
  }

  /** Opens the microphone. Returns whether the tab can be played straight away: not if it failed, or needs setting up first. */
  async function startListening(): Promise<boolean> {
    const a = api.current;
    if (!a?.score) return false;
    setListenError(null);
    backToStart();
    openingMic.current = true;
    try {
      const mic = await openMicrophone();
      // The player was torn down (new tab, or the page left) while the browser asked for the microphone.
      if (api.current !== a) {
        mic.close();
        return false;
      }
      // Drawn at once, so going back to the start never shows the last run's marks there.
      session.current = new ListenSession(a, mic, (latest) => flushSync(() => setResults(latest)));
    } catch (e) {
      setListenError(microphoneProblem(e));
      // Otherwise Play could never play the tab.
      updatePracticeSettings({ listen: false });
      return false;
    } finally {
      openingMic.current = false;
    }
    setListening(true);
    if (getListenSettings().checked) return true;
    openMicSetup();
    return false;
  }

  function setListen(on: boolean) {
    if (openingMic.current) return;
    updatePracticeSettings({ listen: on });
    // Now rather than at Play, as browsers ask for permission, and the first time there's setting up to do.
    if (on) void startListening();
  }

  async function changeMicSetup() {
    if (openingMic.current) return;
    if (!session.current) {
      await startListening();
      if (!session.current) return;
    }
    openMicSetup();
  }

  // Turned off here or on another player.
  useEffect(() => {
    if (!listenOn && session.current) stopListening();
  }, [listenOn]);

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
      {howToHold && !fullScreen && <p data-hand className="mb-1 text-sm font-medium text-amber-800">{howToHold}</p>}
      {covered && (
        <div className="absolute inset-0 flex items-center justify-center">
          <button type="button" className="min-h-11 rounded-full bg-white px-5 font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100" onClick={() => setCovered(false)}>
            Show the tab
          </button>
        </div>
      )}
      {/* Hidden rather than removed, because the player plays what's drawn. */}
      <div ref={scroller} className={`overflow-x-auto ${covered ? 'invisible' : ''}`}>
        <div ref={music} className="relative w-max min-w-full">
          <div ref={host} />
          {path && score && words.length > 0 && <SongWords words={words} path={path} scale={drawnScale} start={countInTicks(score)} end={endTick(score)} />}
          {path && score && <CountInPanel path={path} beats={countInBeats(score)} current={countInBeat} on={countIn} />}
          {path && <LoopPanel path={path} looping={looping} />}
          <div ref={cursor} data-cursor aria-hidden className="pointer-events-none absolute left-0 z-20 w-[3px] bg-amber-600/85" style={path ? { top: path.y, height: path.h } : undefined} />
          {results && <GradeMarks boxes={boxes} results={results} />}
        </div>
      </div>
    </div>
  );

  const controls = (optionsAt: string, between?: ReactNode) => (
    <TabControls
      ready={ready}
      playing={playing}
      onPlayPause={() => void togglePlaying()}
      onRestart={backToStart}
      speed={pct}
      onSpeed={setPct}
      looping={looping}
      onLoop={(on) => updatePracticeSettings({ loop: on })}
      metronome={metronome}
      onMetronome={(on) => updatePracticeSettings({ metronome: on })}
      countIn={countIn}
      onCountIn={(on) => updatePracticeSettings({ countIn: on })}
      listening={listenOn}
      onListen={canListen ? setListen : undefined}
      onMicSetup={() => void changeMicSetup()}
      optionsAt={optionsAt}
    >
      {between}
    </TabControls>
  );

  if (onCard) {
    return (
      <figure
        ref={measureSpace}
        data-tab
        aria-label={title}
        className="flex size-full min-h-0 flex-col overflow-y-auto px-4 pt-2"
      >
        {alerts}
        {tab}
        {cardSlot && createPortal(controls('fixed inset-x-4 bottom-20 max-h-[calc(100dvh-6rem)] sm:right-auto sm:left-6 sm:max-w-xl short:bottom-14 short:max-h-[calc(100dvh-4rem)]'), cardSlot)}
      </figure>
    );
  }

  const FullScreenIcon = fullScreen ? Minimize2 : Maximize2;
  const fullScreenLabel = fullScreen ? 'Exit full screen' : 'Full screen';
  return (
    <figure
      ref={frame}
      className={
        fullScreen
          ? // Not `inset-0`: on a phone that reaches behind the browser's own bars.
            'fixed inset-x-0 top-0 z-50 m-0! flex h-dvh flex-col bg-white p-3 sm:p-4 short:flex-row-reverse short:gap-1 short:p-1'
          : 'my-6 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm max-sm:-mx-4 max-sm:rounded-none max-sm:border-x-0'
      }
    >
      {/* On a short screen in full screen, a rail with Play at the bottom: Safari takes taps along the top edge to bring its bars back. */}
      <div data-rail={fullScreen || undefined} className={`relative flex shrink-0 items-center gap-2 ${fullScreen ? 'short:w-12 short:flex-col-reverse' : 'mb-2'}`}>
        {controls(
          `absolute top-full right-0 mt-1 w-full max-w-md ${fullScreen ? 'short:fixed short:top-auto short:right-15 short:bottom-1 short:max-h-[calc(100dvh-0.5rem)]' : ''}`,
          <figcaption className={`m-0! min-w-0 flex-1 truncate text-base! font-medium text-stone-900! ${fullScreen ? 'short:hidden' : ''}`}>{title}</figcaption>,
        )}
        {/* iPhones have no Escape key or browser full screen to leave, so the way out is always on show. */}
        <button type="button" aria-label={fullScreenLabel} title={fullScreenLabel} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100" onClick={() => setFullScreen(!fullScreen)}>
          <FullScreenIcon className="size-4" aria-hidden />
        </button>
      </div>
      <div className={fullScreen ? 'flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain' : ''}>
        {alerts}
        {fullScreen && (
          <p className="mb-2 hidden items-center gap-2 text-sm text-stone-600 max-sm:portrait:flex">
            <RotateCw className="size-4 shrink-0" aria-hidden />
            Turn your phone sideways to see more of the tab at once.
          </p>
        )}
        {/* The tab is sized to fit what the rest leaves. */}
        <div ref={measureSpace} className={fullScreen ? 'flex min-h-24 flex-1 flex-col overflow-y-auto' : ''}>
          {tab}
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
    <div className="mb-2 flex shrink-0 flex-wrap items-baseline gap-x-4 text-sm text-stone-700 short:mb-0 short:text-xs">
      {graded > 0 || last ? (
        <p data-running-count>
          <span className="text-2xl font-semibold text-green-700 tabular-nums short:text-lg">{right}</span> {graded > 0 ? `of ${graded} right` : 'right so far'}
        </p>
      ) : (
        <p>
          Listening — press Play and play along with the cursor.{' '}
          <span className="whitespace-nowrap short:hidden">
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
