import { SongListView } from './SongListView';

export const metadata = { title: 'Songs · Guitar Master' };

export default function SongsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-1 text-3xl font-semibold">Songs</h1>
      <p className="mb-6 text-stone-600">
        Famous songs chosen to practise what you&apos;ve just learned. Each has easier and harder ways to play it, and
        ways to go deeper: understand it, improvise over it, write like it, and work it out by ear.
      </p>
      <SongListView />
    </main>
  );
}
