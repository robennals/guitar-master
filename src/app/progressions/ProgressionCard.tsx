import Link from 'next/link';
import { numeralsText, STYLES, type Progression } from '@/progressions/book';
import { chartInKey, keyName, keyNamed } from '@/progressions/numerals';

/**
 * A progression at a glance, linking to its page. `children` says why it's shown, e.g. how it relates to another.
 * Next to a `relatedTo` in the same mode, its chords are in that progression's key, so the two can be played together.
 */
export function ProgressionCard({ progression, relatedTo, children }: { progression: Progression; relatedTo?: Progression; children?: React.ReactNode }) {
  const key = keyNamed(relatedTo?.mode === progression.mode ? relatedTo.key : progression.key, progression.mode);
  const chords = chartInKey(progression.chart, key, progression.mode).flat();
  return (
    <li>
      <Link href={`/progressions/${progression.slug}`} className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <h3 className="font-display text-xl font-semibold tracking-tight">{progression.name}</h3>
        <p className="mt-1 text-lg font-medium text-amber-800">{numeralsText(progression)}</p>
        <p className="text-sm text-stone-500">In {keyName(key, progression.mode)}: {chords.map((c) => c.symbol).join(' – ')}</p>
        <p className="mt-3 text-stone-700">{children ?? `${progression.feel}.`}</p>
        <p className="mt-auto pt-3 text-xs font-medium text-stone-500">{progression.styles.map((s) => STYLES[s].label).join(' · ')}</p>
      </Link>
    </li>
  );
}
