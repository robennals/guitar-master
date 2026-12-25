'use client';
import { ChevronDown, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useCatalog } from '@/components/CatalogProvider';
import { MarkDoneButton, SkillLinks } from '@/components/SkillBits';
import type { Video } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';
import { missingPrerequisites } from '@/tree/state';
import { ChartNotesProvider } from '@/widgets/ChordDiagram';
import { useRecentlyTouched, useScreenAwake } from '@/widgets/screen-awake';
import { CardSlotProvider } from './card-slot';
import { lastCards } from './last-card';
import { LessonChecklist, NextUp } from './LessonEnding';

/** A lesson card with its MDX already rendered. */
export type DeckCard =
  | { kind: 'explain'; title: string; text: ReactNode; visual: ReactNode }
  | { kind: 'exercise'; title: string; text: ReactNode; stage: ReactNode; chords: ReactNode; notes: { title: string; body: ReactNode }[] };

interface Props {
  skillId: string;
  title: string;
  cards: DeckCard[];
  /** What to be able to do before marking the lesson done. */
  checklist: ReactNode;
  videos: Video[];
  /** Shown under the list of cards when the lesson's title is tapped. */
  about: ReactNode;
  /** Whether chord charts show the note each string plays: not until a lesson has taught what those are. */
  chartNotes: boolean;
}

/** How long the screen stays on with nobody touching it or playing anything. */
const KEEP_AWAKE_MS = 15 * 60_000;

const PILL = 'min-h-11 rounded-full px-5 font-semibold whitespace-nowrap transition';

/** Whether a key press belongs to the control it was made on (a slider, a menu, a text box) rather than to the deck. */
function usesArrowKeys(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('input, select, textarea, [role="radio"], [contenteditable]') !== null;
}

/** A lesson as cards that each fill the screen: exercises, with short explanations between them. */
export function LessonDeck({ skillId, title, cards, checklist, videos, about, chartNotes }: Props) {
  const saved = lastCards.use()[skillId] ?? 0;
  const done = useProgress().done.has(skillId);
  // After the exercises comes the checklist and, once the lesson is done, what's next.
  const checklistAt = cards.length;
  const lastAt = done ? checklistAt + 1 : checklistAt;
  /** The card to keep showing while the page being left for loads. */
  const [leavingFrom, setLeavingFrom] = useState<number | null>(null);
  const at = leavingFrom ?? Math.min(saved, lastAt);
  const card = cards.at(at);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [listOpen, setListOpen] = useState(false);
  useScreenAwake(useRecentlyTouched(KEEP_AWAKE_MS));

  function go(to: number) {
    if (to < 0 || to > lastAt) return;
    openCard(to);
  }

  function saveCard(to: number) {
    lastCards.set({ ...lastCards.get(), [skillId]: to });
  }

  function openCard(to: number) {
    saveCard(to);
    setLeavingFrom(null);
    setListOpen(false);
  }

  /** Coming back to a finished lesson starts it from the top. */
  function leaveFinished() {
    setLeavingFrom(at);
    saveCard(0);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setListOpen(false);
      if (e.altKey || e.ctrlKey || e.metaKey || usesArrowKeys(e.target)) return;
      if (e.key === 'ArrowRight') go(at + 1);
      if (e.key === 'ArrowLeft') go(at - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 px-4 pt-2 sm:px-6 short:pt-0">
        <Link href="/skills" aria-label="Back to all skills" className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-stone-600 hover:bg-stone-200/60">
          <X className="size-5" aria-hidden />
        </Link>
        <h1 className="min-w-0 shrink-0 max-sm:max-w-[45%]">
          <button type="button" aria-expanded={listOpen} className="flex min-h-11 max-w-full items-center gap-1 text-sm font-medium text-stone-700" onClick={() => setListOpen(!listOpen)}>
            <span className="truncate">{title}</span>
            <ChevronDown className="size-4 shrink-0" aria-hidden />
          </button>
        </h1>
        <Progress cards={cards} at={at} onGo={go} />
      </header>

      {/* Remounted for each card, so leaving one stops whatever it was playing. */}
      <ChartNotesProvider show={chartNotes}>
      <CardSlotProvider value={slot} key={at}>
        {at === 0 && <LockedNote skillId={skillId} />}
        {at > checklistAt ? (
          <section aria-label="What's next" className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-10">
            <NextUp skillId={skillId} title={title} onLeave={leaveFinished} />
          </section>
        ) : !card ? (
          <section aria-label="End of the lesson" className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-10">
            <LessonChecklist skillId={skillId} checklist={checklist} videos={videos} />
          </section>
        ) : card.kind === 'explain' ? (
          <Explanation card={card} />
        ) : (
          <Exercise card={card} />
        )}
        <footer className="flex shrink-0 items-center gap-2 px-4 py-3 sm:px-6 max-sm:portrait:flex-wrap short:py-1.5">
          <div ref={setSlot} className="flex min-w-0 flex-1 items-center gap-2 empty:max-sm:portrait:hidden max-sm:portrait:basis-full" />
          {at === checklistAt && <MarkDoneButton skillId={skillId} onDone={() => openCard(checklistAt + 1)} />}
          {at > 0 && (
            <button type="button" className={`${PILL} text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100`} onClick={() => go(at - 1)}>
              Back
            </button>
          )}
          {at < lastAt && (
            <button type="button" className={`${PILL} bg-stone-900 text-white hover:bg-stone-700 max-sm:portrait:flex-1`} onClick={() => go(at + 1)}>
              {at === checklistAt ? 'What’s next' : 'Next'}
            </button>
          )}
        </footer>
      </CardSlotProvider>
      </ChartNotesProvider>

      {listOpen && (
        <nav aria-label="Cards in this lesson" className="absolute inset-x-0 top-14 bottom-0 z-30 overflow-y-auto bg-[#faf8f5] px-4 pb-8 sm:px-10 short:top-11">
          <ol className="gap-x-10 sm:columns-2">
            {[...cards.map((c) => ({ title: c.title, isExercise: c.kind === 'exercise' })), { title: 'Can you do this?', isExercise: false }].map((c, i) => (
              <li key={c.title} className="break-inside-avoid">
                <button
                  type="button"
                  aria-current={i === at ? 'step' : undefined}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-stone-200/50 ${i === at ? 'bg-amber-100' : ''}`}
                  onClick={() => go(i)}
                >
                  <Marker isExercise={c.isExercise} state={i < at ? 'past' : i === at ? 'here' : 'ahead'} className={c.isExercise ? 'w-6' : ''} />
                  {c.title}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-6 border-t border-stone-200 pt-5">{about}</div>
        </nav>
      )}
    </main>
  );
}

type MarkerState = 'past' | 'here' | 'ahead';
const MARKER_COLOUR: Record<MarkerState, string> = { past: 'bg-amber-600', here: 'bg-stone-900', ahead: 'bg-stone-300' };

/** A bar for an exercise, a dot for an explanation. */
function Marker({ isExercise, state, className = '' }: { isExercise: boolean; state: MarkerState; className?: string }) {
  return <span aria-hidden className={`block shrink-0 rounded-full ${isExercise ? 'h-1.5' : 'size-2.5'} ${MARKER_COLOUR[state]} ${className}`} />;
}

function Progress({ cards, at, onGo }: { cards: DeckCard[]; at: number; onGo: (to: number) => void }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      {[...cards, null].map((c, i) => {
        const isExercise = c?.kind === 'exercise';
        return (
          <button
            key={i}
            type="button"
            aria-label={c ? `${isExercise ? 'Exercise' : 'Explanation'}: ${c.title}` : 'Can you do this?'}
            aria-current={i === at ? 'step' : undefined}
            title={c?.title ?? 'Can you do this?'}
            className={`py-4 ${isExercise ? 'min-w-1 flex-1' : 'shrink-0'}`}
            onClick={() => onGo(i)}
          >
            <Marker isExercise={isExercise} state={i < at ? 'past' : i === at ? 'here' : 'ahead'} className={isExercise ? 'w-full' : ''} />
          </button>
        );
      })}
    </div>
  );
}

function LockedNote({ skillId }: { skillId: string }) {
  const { tree } = useCatalog();
  const { done } = useProgress();
  const missing = done.has(skillId) ? [] : missingPrerequisites(tree, done, skillId);
  if (!missing.length) return null;
  return (
    <p className="mx-4 shrink-0 rounded-xl bg-stone-200/60 px-4 py-2 text-sm text-stone-700 max-sm:py-1 sm:mx-6 short:hidden max-sm:portrait:[@media(max-height:600px)]:hidden">
      This lesson uses things taught in: <SkillLinks ids={missing} />
    </p>
  );
}

const TITLE = 'font-display font-semibold tracking-tight text-balance';

function Explanation({ card }: { card: Extract<DeckCard, { kind: 'explain' }> }) {
  return (
    <section
      aria-label={card.title}
      className={`mx-auto grid min-h-0 w-full max-w-6xl flex-1 items-center-safe gap-x-12 gap-y-4 overflow-y-auto max-sm:portrait:gap-y-3 px-6 sm:px-10 short:gap-x-8 short:px-6 ${card.visual ? 'landscape:grid-cols-[5fr_6fr] portrait:content-center-safe' : 'max-w-3xl'}`}
    >
      <div>
        <h2 className={`${TITLE} mb-4 text-4xl max-sm:portrait:mb-2 max-sm:portrait:text-[1.7rem] max-sm:portrait:leading-tight short:mb-1 short:text-xl`}>{card.title}</h2>
        <div className="card-text text-lg leading-relaxed max-sm:portrait:text-base max-sm:portrait:leading-normal short:text-[0.95rem] short:leading-snug">{card.text}</div>
      </div>
      {card.visual && <div className="card-visual flex min-w-0 flex-col items-center justify-center gap-4">{card.visual}</div>}
    </section>
  );
}

/**
 * What an exercise card leaves out above the exercise when height is short, in the order to try them:
 * nothing, its chord charts, or those and any text past three lines. More shows what's left out.
 */
const PACKINGS = ['all', 'no-chords', 'short-text'] as const;
type Packing = (typeof PACKINGS)[number];

/** The height tab needs, with its chord names and how to hold it, at the size it's drawn on a phone. */
const TAB_HEIGHT = 215;

function stageFits(stage: HTMLElement): boolean {
  // Tab is drawn later, so it can't be measured yet.
  return stage.querySelector('[data-tab]') ? stage.clientHeight >= TAB_HEIGHT : stage.scrollHeight <= stage.clientHeight;
}

/** Leaves out only as much above the exercise as it takes for the exercise to fit, whenever the card changes size. */
function usePacking() {
  const section = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [packing, setPacking] = useState<Packing>('all');
  const [textCut, setTextCut] = useState(false);

  useLayoutEffect(() => {
    const [card, words, exercise] = [section.current, text.current, stage.current];
    if (!card || !words || !exercise) return;
    const pack = () => {
      for (const next of PACKINGS) {
        // Set directly, to measure each before anything is drawn.
        card.dataset.packing = next;
        setPacking(next);
        if (stageFits(exercise)) break;
      }
      setTextCut(words.scrollHeight > words.clientHeight + 1);
    };
    pack();
    const observer = new ResizeObserver(pack);
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return { section, text, stage, packing, textCut };
}

function Exercise({ card }: { card: Extract<DeckCard, { kind: 'exercise' }> }) {
  const [notesOpen, setNotesOpen] = useState(false);
  const { section, text, stage, packing, textCut } = usePacking();
  const chordsLeftOut = card.chords !== null && packing !== 'all';
  const hasMore = card.notes.length > 0 || chordsLeftOut || textCut;
  return (
    <section ref={section} data-packing={packing} aria-label={card.title} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 sm:px-6">
      <div className="relative z-20 flex min-h-20 shrink-0 items-center gap-x-5 gap-y-1 max-sm:portrait:min-h-0 max-sm:portrait:flex-wrap max-sm:portrait:py-2 short:min-h-12">
        <h2 className={`${TITLE} text-2xl max-sm:portrait:min-w-0 max-sm:portrait:flex-1 landscape:max-w-[40%] short:text-lg`}>{card.title}</h2>
        <div className="min-w-0 flex-1 max-sm:portrait:order-1 max-sm:portrait:basis-full short:text-sm">
          <div ref={text} className="card-text in-data-[packing=short-text]:line-clamp-3">{card.text}</div>
        </div>
        {hasMore && (
          <button type="button" aria-expanded={notesOpen} className="min-h-11 shrink-0 rounded-full bg-white px-4 text-sm font-medium ring-1 ring-stone-300 hover:bg-stone-100 max-sm:portrait:-my-1 short:min-h-9" onClick={() => setNotesOpen(!notesOpen)}>
            {notesOpen ? 'Close' : 'More'}
          </button>
        )}
        {card.chords && <div className="card-chords flex shrink-0 gap-1 in-data-[packing=no-chords]:hidden in-data-[packing=short-text]:hidden max-sm:portrait:order-2 max-sm:portrait:w-full max-sm:portrait:shrink">{card.chords}</div>}
        {hasMore && notesOpen && (
          <div data-notes className="absolute inset-x-0 top-full flex gap-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-xl portrait:flex-col portrait:gap-4 short:gap-5 short:p-3">
            {textCut && <div className="card-text min-w-0 flex-1 text-[0.95rem] leading-normal short:text-sm">{card.text}</div>}
            {chordsLeftOut && <div className="card-chords flex min-w-0 flex-wrap gap-1">{card.chords}</div>}
            {card.notes.map((n) => (
              <div key={n.title} className="card-text min-w-0 flex-1 text-[0.95rem] leading-normal short:text-sm">
                <h3 className="mb-1 font-semibold">{n.title}</h3>
                {n.body}
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Playing something means the notes have been read. */}
      <div ref={stage} className="card-stage flex min-h-36 flex-1 flex-col overflow-auto rounded-2xl border border-stone-200 bg-white" onPointerDown={() => setNotesOpen(false)}>
        {card.stage}
      </div>
    </section>
  );
}
