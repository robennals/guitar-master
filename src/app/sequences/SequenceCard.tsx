import Link from 'next/link';
import { numeralsText, STYLES, type Sequence } from '@/sequences/book';
import { chartInKey, keyName, keyNamed } from '@/sequences/numerals';

/**
 * A sequence at a glance, linking to its page. `children` says why it's shown, e.g. how it relates to another.
 * Next to a `relatedTo` in the same mode, its chords are in that sequence's key, so the two can be played together.
 */
export function SequenceCard({ sequence, relatedTo, children }: { sequence: Sequence; relatedTo?: Sequence; children?: React.ReactNode }) {
  const key = keyNamed(relatedTo?.mode === sequence.mode ? relatedTo.key : sequence.key, sequence.mode);
  const chords = chartInKey(sequence.chart, key, sequence.mode).flat();
  return (
    <li>
      <Link href={`/sequences/${sequence.slug}`} className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <h3 className="font-display text-xl font-semibold tracking-tight">{sequence.name}</h3>
        <p className="mt-1 text-lg font-medium text-amber-800">{numeralsText(sequence)}</p>
        <p className="text-sm text-stone-500">In {keyName(key, sequence.mode)}: {chords.map((c) => c.symbol).join(' – ')}</p>
        <p className="mt-3 text-stone-700">{children ?? `${sequence.feel}.`}</p>
        <p className="mt-auto pt-3 text-xs font-medium text-stone-500">{sequence.styles.map((s) => STYLES[s].label).join(' · ')}</p>
      </Link>
    </li>
  );
}
