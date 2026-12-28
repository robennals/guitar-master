'use client';
import { Check, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useCatalog } from '@/components/CatalogProvider';
import type { TestPart } from '@/content/level-test';
import { shuffled } from '@/music/ear';
import type { Grade } from '@/music/listen';
import { useProgress } from '@/progress/ProgressProvider';
import { ChangeTimer } from '@/widgets/ChangeTimer';
import { EarQuiz } from '@/widgets/EarQuiz';
import { TabPlayer } from '@/widgets/TabPlayer';
import { CardSlotProvider } from './card-slot';

interface Props {
  level: number;
  levelTitle: string;
  parts: TestPart[];
}

interface Result {
  passed: boolean;
  /** "72% of the notes". */
  score: string;
}

const PILL = 'min-h-11 rounded-full px-5 font-semibold whitespace-nowrap transition';

/** Each note scores a point, or half if it was nearly right or not clearly heard. */
export function percentRight({ hit, close, miss }: Record<Grade, number>): number {
  const total = hit + close + miss;
  return total ? Math.round((100 * (hit + close / 2)) / total) : 0;
}

/**
 * For someone who can already play: a few things to do from across a level,
 * each judged by the app. Passing them all marks that level's lessons, and
 * those of every level before it, as done.
 */
export function LevelTest({ level, levelTitle, parts }: Props) {
  const { skills } = useCatalog();
  const { done, apply, mode } = useProgress();
  const [at, setAt] = useState(-1);
  const [results, setResults] = useState<ReadonlyMap<number, Result>>(new Map());
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const part = parts.at(at);
  const passed = parts.filter((_, i) => results.get(i)?.passed).length;
  const covered = [...skills.values()].filter((s) => s.level <= level && !s.outline);
  const left = covered.filter((s) => !done.has(s.id));

  /** A pass stays passed: trying again can't lose it. */
  function record(i: number, result: Result) {
    setResults((before) => (before.get(i)?.passed ? before : new Map(before).set(i, result)));
  }

  return (
    <main className="flex h-dvh flex-col overflow-hidden">
      <header className="flex shrink-0 items-center gap-3 px-4 pt-2 sm:px-6 short:pt-0">
        <Link href="/skills" aria-label="Back to all skills" className="-ml-2 flex size-11 items-center justify-center rounded-full text-stone-600 hover:bg-stone-200/60">
          <X className="size-5" aria-hidden />
        </Link>
        <h1 className="font-medium text-stone-700">Skip level {level}: {levelTitle}</h1>
      </header>
      <CardSlotProvider value={slot} key={at}>
        {at < 0 ? (
          <section aria-label="About this test" className="mx-auto min-h-0 w-full max-w-2xl flex-1 overflow-y-auto px-5 py-6 short:py-2">
            <h2 className="font-display text-3xl font-semibold tracking-tight">Already play this well?</h2>
            <p className="mt-2 text-lg text-stone-700">
              Pass these {parts.length} and {level > 0 ? `every lesson up to level ${level}` : 'every lesson in level 0'} is marked done. Try each as often as you like. The app listens to you play, so sit near your microphone, tuned up.
            </p>
            <ol className="mt-5 space-y-1">
              {parts.map((p, i) => (
                <li key={p.title}>
                  <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-stone-200/50" onClick={() => setAt(i)}>
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-sm ${results.get(i)?.passed ? 'bg-emerald-600 text-white' : 'bg-stone-200'}`}>
                      {results.get(i)?.passed ? <Check className="size-4" aria-label="Passed" /> : i + 1}
                    </span>
                    <span><span className="font-medium">{p.title}</span> <span className="text-stone-600">{p.proves}</span></span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ) : part ? (
          <section aria-label={part.title} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 sm:px-6">
            <div className="flex min-h-16 shrink-0 flex-wrap items-center gap-x-5 py-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight short:text-lg">{part.title}</h2>
              <p className="flex-1">{toPass(part)}</p>
              <Verdict result={results.get(at)} />
            </div>
            <div className="card-stage flex min-h-36 flex-1 flex-col overflow-auto rounded-2xl border border-stone-200 bg-white">
              <Part part={part} onResult={(r) => record(at, r)} />
            </div>
          </section>
        ) : null}
        {at >= parts.length && (
          <section aria-label="Result" className="mx-auto min-h-0 w-full max-w-2xl flex-1 overflow-y-auto px-5 py-10 short:py-3">
            <h2 className="font-display text-4xl font-semibold tracking-tight">{passed === parts.length ? 'You passed' : `${passed} of ${parts.length} passed`}</h2>
            {passed < parts.length ? (
              <p className="mt-3 text-lg text-stone-700">Go back and try the others again whenever you like. What you’ve passed stays passed until you leave this page.</p>
            ) : left.length ? (
              <>
                <p className="mt-3 text-lg text-stone-700">Mark {left.length} {left.length === 1 ? 'lesson' : 'lessons'} done and carry on from level {level + 1}?</p>
                <button type="button" disabled={mode === 'loading'} className={`${PILL} mt-5 bg-amber-500 text-lg text-stone-950 hover:bg-amber-400`} onClick={() => void apply({ kind: 'skills', ids: left.map((s) => s.id) })}>
                  Clear level {level}
                </button>
              </>
            ) : (
              <p className="mt-3 text-lg text-stone-700">✓ Level {level} is cleared. <Link href="/skills" className="font-medium underline">See what’s next</Link></p>
            )}
          </section>
        )}
        <footer className="flex shrink-0 items-center gap-2 px-4 py-3 sm:px-6 max-sm:portrait:flex-wrap short:py-1.5">
          <div ref={setSlot} className="flex min-w-0 flex-1 items-center gap-2 max-sm:portrait:flex-none empty:max-sm:portrait:hidden" />
          {at >= 0 && <button type="button" className={`${PILL} text-stone-700 ring-1 ring-stone-300 hover:bg-stone-100`} onClick={() => setAt(at - 1)}>Back</button>}
          {at < parts.length && (
            <button type="button" className={`${PILL} bg-stone-900 text-white hover:bg-stone-700 max-sm:portrait:flex-1`} onClick={() => setAt(at + 1)}>
              {at < 0 ? 'Start' : at === parts.length - 1 ? 'Finish' : 'Next'}
            </button>
          )}
        </footer>
      </CardSlotProvider>
    </main>
  );
}

function toPass(part: TestPart): string {
  switch (part.kind) {
    case 'tab':
      return `Turn on Listen under Options, then play it through at 100% speed. ${part.pass}% of the notes passes.`;
    case 'changes':
      return `Make ${part.pass} clean changes in ${part.seconds} seconds, with the app counting.`;
    case 'ear':
      return `Get ${part.pass} of ${part.rounds} right.`;
    case 'questions':
      return `Get ${part.pass} of ${part.questions.length} right.`;
  }
}

function Verdict({ result }: { result?: Result }) {
  if (!result) return null;
  return (
    <p aria-live="polite" className={`font-semibold ${result.passed ? 'text-emerald-700' : 'text-amber-800'}`}>
      {result.passed ? 'Passed' : 'Not yet'}: {result.score}
    </p>
  );
}

function Part({ part, onResult }: { part: TestPart; onResult: (result: Result) => void }) {
  switch (part.kind) {
    case 'tab':
      return (
        <TabPlayer
          tex={part.tex}
          title={part.title}
          hand={part.hand}
          onRun={(tally, speed) => {
            const percent = percentRight(tally);
            const slow = speed < 100 ? `, but at ${speed}% speed` : '';
            onResult({ passed: percent >= part.pass && !slow, score: `${percent}% of the notes${slow}` });
          }}
        />
      );
    case 'changes':
      return <ChangeTimer from={part.from} to={part.to} seconds={part.seconds} scoreKey={`test:${part.from}-${part.to}`} onHeard={(count) => onResult({ passed: count >= part.pass, score: `${count} changes` })} />;
    case 'ear':
      return <EarQuiz kind={part.quiz} options={part.options} rounds={part.rounds} scoreKey={`test:${part.title}`} onFinish={(score) => onResult({ passed: score >= part.pass, score: `${score} of ${part.rounds}` })} />;
    case 'questions':
      return <Questions part={part} onResult={onResult} />;
  }
}

function Questions({ part, onResult }: { part: Extract<TestPart, { kind: 'questions' }>; onResult: (result: Result) => void }) {
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<ReadonlyMap<number, string>>(new Map());
  const questions = useMemo(() => part.questions.map((q) => ({ ...q, right: q.answers[0], answers: shuffled(q.answers) })), [part, attempt]);
  const [marked, setMarked] = useState(false);
  const score = questions.filter((q, i) => picked.get(i) === q.right).length;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 p-5">
      {questions.map((q, i) => (
        <fieldset key={q.ask}>
          <legend className="mb-2 font-medium">{q.ask}</legend>
          <div className="flex flex-wrap gap-2">
            {q.answers.map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={picked.get(i) === a}
                disabled={marked}
                className={`min-h-11 rounded-xl px-4 ring-1 ${picked.get(i) === a ? 'bg-amber-100 ring-amber-600' : 'ring-stone-300'}`}
                onClick={() => setPicked(new Map(picked).set(i, a))}
              >
                {a}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {marked ? (
        <button type="button" className={`${PILL} ring-1 ring-stone-300`} onClick={() => { setAttempt(attempt + 1); setPicked(new Map()); setMarked(false); }}>Try again</button>
      ) : (
        <button
          type="button"
          disabled={picked.size < questions.length}
          className={`${PILL} bg-amber-500 text-stone-950 disabled:opacity-50`}
          onClick={() => {
            setMarked(true);
            onResult({ passed: score >= part.pass, score: `${score} of ${questions.length}` });
          }}
        >
          Check my answers
        </button>
      )}
    </div>
  );
}
