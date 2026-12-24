import Link from 'next/link';
import { NeckMap } from '@/widgets/NeckMap';

export const metadata = { title: 'Every note on the neck · Guitar Master' };

export default function FretboardPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 max-sm:py-6">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight max-sm:text-3xl">Every note on the neck</h1>
      <p className="mb-6 max-w-3xl text-lg text-stone-600 max-sm:text-base">
        In standard tuning. A note between two letters has two names, like F♯ and G♭. From fret 12, everything starts
        again. To see one chord’s notes on the neck, open it in
        the <Link href="/chords" className="font-medium text-amber-700 hover:underline">chord book</Link>. To learn how the notes are
        named, see <Link href="/skills/the-musical-alphabet" className="font-medium text-amber-700 hover:underline">the musical alphabet</Link>.
      </p>
      <NeckMap />
    </main>
  );
}
