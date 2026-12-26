import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadContent } from '@/content/load';
import { newSongChords } from '@/content/sequence';
import { SongCover } from '@/components/SongCover';
import { renderMdx } from '@/lib/mdx';
import { numeralsText, progressionsForSong } from '@/progressions/book';
import { SongParts } from './SongParts';
import { songComponents } from './song-tabs';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const song = loadContent().songs.get((await params).id);
  return { title: song ? `${song.title} · Guitar Master` : 'Guitar Master' };
}

export default async function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = loadContent();
  const song = content.songs.get(id);
  if (!song) notFound();
  const progressions = progressionsForSong(id);
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center gap-5 sm:gap-6">
        <SongCover song={song} className="h-24 w-24 rounded-2xl shadow-lg sm:h-32 sm:w-32" />
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wide text-stone-500 uppercase">Level {song.level} · Key of {song.key}</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{song.title}</h1>
          <p className="mt-1 text-xl text-stone-600">{song.artist}</p>
          {song.publicDomain && <p className="mt-1 text-sm text-stone-500">{song.publicDomain.origin}. Nobody owns it now, so the full tab is here.</p>}
        </div>
      </div>
      <div className="mb-10 flex flex-wrap gap-2 text-sm">
        {song.links.recording && (
          <a className="rounded-full bg-stone-900 px-4 py-2 font-medium text-white shadow-sm transition hover:bg-stone-700" href={song.links.recording.url} target="_blank" rel="noreferrer">
            ▶ Listen: {song.links.recording.label}
          </a>
        )}
      </div>
      <SongParts songId={id} newChords={newSongChords(content, song)} />
      {progressions.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">Chord progressions in this song</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {progressions.map(({ progression, song: use }) => (
              <li key={progression.slug}>
                <Link href={`/progressions/${progression.slug}`} className="block h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                  <span className="block font-semibold">{progression.name}</span>
                  <span className="block text-stone-700">{numeralsText(progression)}</span>
                  {use.note && <span className="mt-1 block text-sm text-stone-500">Here: {use.note}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {song.outline ? (
        <p className="mt-8 rounded-2xl border border-dashed border-stone-300 p-6 text-stone-600">Write-up coming soon.</p>
      ) : (
        <div className="prose prose-stone prose-lg prose-code:before:content-none prose-code:after:content-none mt-10 max-w-none">{await renderMdx(song.body, songComponents(song))}</div>
      )}
    </main>
  );
}
