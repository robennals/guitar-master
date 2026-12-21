import Link from 'next/link';
import type { BookEntry } from '@/chords/book';
import type { Difficulty } from '@/chords/voicings';
import { ChordDiagram } from '@/widgets/ChordDiagram';

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  Easy: 'bg-emerald-50 text-emerald-700',
  Medium: 'bg-amber-50 text-amber-800',
  Hard: 'bg-rose-50 text-rose-700',
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${DIFFICULTY_STYLES[difficulty]}`}>{difficulty}</span>;
}

/** A chord's easiest shape, linking to its page in the chord book. */
export function ChordCard({ entry, children }: { entry: BookEntry; children?: React.ReactNode }) {
  const easiest = entry.voicings[0];
  return (
    <li className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
      <ChordDiagram name={entry.chord.symbol} frets={easiest.frets} fingers={easiest.fingers} barre={easiest.barre} />
      <Link href={`/chords/${entry.chord.slug}`} className="text-center text-sm font-medium text-stone-700 hover:text-stone-900 hover:underline">
        {entry.chord.name}
        <span className="block text-xs font-normal text-stone-500">
          {entry.voicings.length} {entry.voicings.length === 1 ? 'shape' : 'shapes'} →
        </span>
      </Link>
      {children}
    </li>
  );
}
