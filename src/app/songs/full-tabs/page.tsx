import { SongListView } from '../SongListView';

export const metadata = { title: 'Full tabs · Guitar Master' };

export default function FullTabsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 font-display text-4xl font-semibold tracking-tight">Songs with full tabs</h1>
      <p className="mb-8 max-w-3xl text-lg text-stone-600">
        Carols, classical pieces and old songs that nobody owns any more, so you can play them here from start to finish.
        Each comes with its hard parts to practise, how it works, and ways to improvise on its ideas.
      </p>
      <SongListView section="full-tabs" />
    </main>
  );
}
