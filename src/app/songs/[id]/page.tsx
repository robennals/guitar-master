import { notFound } from 'next/navigation';
import { loadContent } from '@/content/load';
import { renderMdx } from '@/lib/mdx';
import { SongParts } from './SongParts';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const song = loadContent().songs.get((await params).id);
  return { title: song ? `${song.title} · Guitar Master` : 'Guitar Master' };
}

export default async function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const song = loadContent().songs.get(id);
  if (!song) notFound();
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <p className="text-sm text-stone-500">Level {song.level} · Key of {song.key}</p>
      <h1 className="text-3xl font-semibold">{song.title}</h1>
      <p className="mb-6 text-lg text-stone-600">{song.artist}</p>
      <div className="mb-8 flex flex-wrap gap-3 text-sm">
        {song.links.recording && (
          <a className="rounded-lg border border-stone-300 bg-white px-3 py-2 hover:bg-stone-50" href={song.links.recording.url} target="_blank" rel="noreferrer">
            ▶ Listen: {song.links.recording.label}
          </a>
        )}
        {song.links.tabs.map((t) => (
          <a key={t.url} className="rounded-lg border border-stone-300 bg-white px-3 py-2 hover:bg-stone-50" href={t.url} target="_blank" rel="noreferrer">
            Full tab: {t.label} ↗
          </a>
        ))}
      </div>
      <SongParts songId={id} />
      {song.outline ? (
        <p className="mt-8 rounded-xl border border-dashed border-stone-300 p-6 text-stone-600">Write-up coming soon.</p>
      ) : (
        <div className="prose prose-stone prose-code:before:content-none prose-code:after:content-none mt-10 max-w-none">{await renderMdx(song.body)}</div>
      )}
    </main>
  );
}
