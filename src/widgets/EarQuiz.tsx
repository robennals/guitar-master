'use client';
import { useState } from 'react';
import { makeQuestion, type Question, type QuizKind } from '@/music/ear';
import { useProgress } from '@/progress/ProgressProvider';
import { playTex } from './synth';

interface Props {
  kind: QuizKind;
  options: string[];
  rounds?: number;
  /** Where the learner's best score is saved, e.g. "ear:major-minor". */
  scoreKey: string;
  /** Called with the score at the end of each go. */
  onFinish?: (score: number) => void;
}

/** Plays a sound, the learner picks what they heard; a short scored round. */
export function EarQuiz({ kind, options, rounds = 10, scoreKey, onFinish }: Props) {
  const { snapshot, apply } = useProgress();
  const best = snapshot.scores[scoreKey];
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const finished = round >= rounds;

  async function next() {
    const q = makeQuestion(kind, options);
    setQuestion(q);
    setPicked(null);
    await playTex(q.tex);
  }

  function answer(option: string) {
    if (!question || picked) return;
    setPicked(option);
    const correct = option === question.answer;
    const newScore = score + (correct ? 1 : 0);
    setScore(newScore);
    const newRound = round + 1;
    setRound(newRound);
    if (newRound < rounds) return;
    void apply({ kind: 'score', key: scoreKey, score: newScore });
    onFinish?.(newScore);
  }

  function restart() {
    setRound(0);
    setScore(0);
    setQuestion(null);
    setPicked(null);
  }

  const button = 'min-h-11 rounded-md border px-4 py-2';
  return (
    <figure className="my-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between text-sm text-stone-600">
        <span>Ear quiz · round {Math.min(round + (picked ? 0 : 1), rounds)} of {rounds}</span>
        <span>Score {score}{best !== undefined && ` · best ${best}/${rounds}`}</span>
      </div>
      {finished ? (
        <div className="space-y-3">
          <p className="font-medium">You got {score} out of {rounds}.</p>
          <button type="button" className={`${button} border-amber-600 bg-amber-600 text-white`} onClick={restart}>Go again</button>
        </div>
      ) : !question || picked ? (
        <div className="space-y-3">
          {picked && question && (
            <p className={picked === question.answer ? 'text-green-700' : 'text-red-700'}>
              {picked === question.answer ? 'Yes!' : `No — it was ${question.answer}.`}{' '}
              <button type="button" className="underline" onClick={() => playTex(question.tex)}>Hear it again</button>
            </p>
          )}
          <button type="button" className={`${button} border-amber-600 bg-amber-600 text-white`} onClick={next}>
            {question ? 'Next sound' : 'Play the first sound'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <button type="button" className={`${button} border-stone-300`} onClick={() => playTex(question.tex)}>▶ Play again</button>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o} type="button" className={`${button} border-stone-400 hover:bg-stone-100`} onClick={() => answer(o)}>
                {o}
              </button>
            ))}
          </div>
        </div>
      )}
    </figure>
  );
}
