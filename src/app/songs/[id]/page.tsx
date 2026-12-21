import { notFound } from 'next/navigation';
import { loadContent } from '@/content/load';
import { SongCover } from '@/components/SongCover';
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
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center gap-5 sm:gap-6">
        <SongCover song={song} className="h-24 w-24 rounded-2xl shadow-lg sm:h-32 sm:w-32" />
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wide text-stone-500 uppercase">Level {song.level} · Key of {song.key}</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{song.title}</h1>
          <p className="mt-1 text-xl text-stone-600">{song.artist}</p>
        </div>
      </div>
      <div className="mb-10 flex flex-wrap gap-2 text-sm">
        {song.links.recording && (
          <a className="rounded-full bg-stone-900 px-4 py-2 font-medium text-white shadow-sm transition hover:bg-stone-700" href={song.links.recording.url} target="_blank" rel="noreferrer">
            ▶ Listen: {song.links.recording.label}
          </a>
        )}
        {song.links.tabs.map((t) => (
          <a key={t.url} className="rounded-full bg-white px-4 py-2 font-medium text-stone-700 shadow-sm ring-1 ring-stone-200 transition hover:ring-stone-300" href={t.url} target="_blank" rel="noreferrer">
            Full tab: {t.label} ↗
          </a>
        ))}
      </div>
      <SongParts songId={id} />
      {song.outline ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 p-6 text-stone-600">Write-up coming soon.</p>
      ) : (
        <div className="prose prose-stone prose-lg prose-code:before:content-none prose-code:after:content-none mt-10 max-w-none">{await renderMdx(song.body)}</div>
      )}
    </main>
  );
}
