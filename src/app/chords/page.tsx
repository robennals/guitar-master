import Link from 'next/link';
import { ChordBookView } from './ChordBookView';

export const metadata = { title: 'Chord book · Guitar Master' };

export default function ChordsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Chord book</h1>
      <p className="mb-8 max-w-3xl text-lg text-stone-600">
        Look up any chord: every way to play it, easiest first, and the chords you can play instead — including
        simpler ones while you&apos;re still learning. To put them together, see
        common <Link href="/progressions" className="font-medium text-amber-700 hover:underline">chord progressions</Link>.
        To find any note, see <Link href="/fretboard" className="font-medium text-amber-700 hover:underline">every note on the neck</Link>.
      </p>
      <ChordBookView />
    </main>
  );
}
