import { SongListView } from './SongListView';

export const metadata = { title: 'Songs · Guitar Master' };

export default function SongsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Songs</h1>
      <p className="mb-8 max-w-3xl text-lg text-stone-600">
        Famous songs chosen to practise what you&apos;ve just learned. Each has easier and harder ways to play it, and
        ways to go deeper: understand it, improvise over it, write like it, and work it out by ear.
      </p>
      <SongListView section="famous" />
    </main>
  );
}
