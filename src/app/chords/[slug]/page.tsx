import Link from 'next/link';
import { notFound } from 'next/navigation';
import { capoOptions, chordBook, substitutesFor, type SubstituteKind } from '@/chords/book';
import { chordNotes } from '@/chords/theory';
import { loadContent } from '@/content/load';
import { ChordDiagram } from '@/widgets/ChordDiagram';
import { NeckMap } from '@/widgets/NeckMap';
import { ChordCard, DifficultyBadge } from '../ChordCard';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const entry = chordBook().get((await params).slug);
  return { title: entry ? `${entry.chord.symbol} chord · Guitar Master` : 'Guitar Master' };
}

const KIND_HEADINGS: Record<SubstituteKind, { title: string; blurb: string }> = {
  'same-notes': { title: 'Same notes, different name', blurb: 'Any shape of these plays exactly the same notes.' },
  simpler: { title: 'Simpler chords', blurb: 'Fewer notes — they keep the chord’s job but lose some colour.' },
  swap: { title: 'Swap in a different chord', blurb: 'Different chords that share notes with this one, so they fit the same spot in a song.' },
  richer: { title: 'Richer versions', blurb: 'Add a note for more colour.' },
};

export default async function ChordPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = chordBook().get(slug);
  if (!entry) notFound();
  const { chord } = entry;
  const skills = loadContent().skills;
  const capos = capoOptions(entry);
  const subs = substitutesFor(entry);
  const easiest = entry.voicings[0].score;
  const kinds = (['same-notes', 'simpler', 'swap', 'richer'] as const).filter((k) => subs.some((s) => s.kind === k));

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/chords" className="text-sm font-medium text-stone-500 hover:text-stone-900">← Chord book</Link>
      <header className="mt-4 mb-10">
        <p className="text-sm font-semibold tracking-wide text-stone-500 uppercase">{chord.quality.name} chord</p>
        <h1 className="mt-1 font-display text-5xl font-semibold tracking-tight">{chord.symbol}</h1>
        <p className="mt-1 text-xl text-stone-600">
          {chord.name}
          {chord.root.alias && <span className="text-stone-400"> · also written {chord.root.alias}{chord.quality.symbol}</span>}
        </p>
        <p className="mt-4 max-w-2xl text-stone-700">{chord.quality.sound}</p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Notes in the chord">
          {chordNotes(chord).map((n) => (
            <li key={n.label} className="rounded-xl bg-white px-3 py-1.5 text-center ring-1 ring-stone-200">
              <span className="block font-semibold">{n.name}</span>
              <span className="block text-xs text-stone-500">{n.label === '1' ? 'root' : n.label}</span>
            </li>
          ))}
        </ul>
      </header>

      <section className="mb-12">
        <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">Ways to play it</h2>
        <p className="mb-4 text-stone-600">Easiest first. Tap a string to hear it on its own.</p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {entry.voicings.map((v) => (
            <li key={v.frets} className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-sm">
              <ChordDiagram name={chord.symbol} frets={v.frets} fingers={v.fingers} barre={v.barre} />
              <DifficultyBadge difficulty={v.difficulty} />
              <p className="text-sm text-stone-600">{v.shape}</p>
              {v.lesson && skills.has(v.lesson) && (
                <Link href={`/skills/${v.lesson}`} className="text-sm font-medium text-amber-700 hover:underline">
                  Learn it: {skills.get(v.lesson)!.title}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-12">
        <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">Its notes on the neck</h2>
        <p className="mb-4 text-stone-600">
          Every shape above picks from these. The root is orange. See <Link href="/fretboard" className="font-medium text-amber-700 hover:underline">every note on the neck</Link>.
        </p>
        <NeckMap chord={chord.symbol} />
      </section>

      {capos.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">Easier with a capo</h2>
          <p className="mb-4 text-stone-600">
            Clamp a capo on and play a familiar open shape: it sounds as {chord.symbol}. Handy when a whole song
            sits in a hard key — see <Link className="text-amber-700 hover:underline" href="/skills/capo-basics">using a capo</Link>.
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {capos.map((o) => (
              <li key={o.capo} className="flex flex-col items-center gap-2 rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-sm">
                <ChordDiagram name={`${o.shape.chord.symbol} shape`} frets={o.frets} fingers={o.voicing.fingers} capo={o.capo} soundsAs={chord.symbol} />
                <p className="text-sm text-stone-600">
                  Capo on fret {o.capo}, play{' '}
                  <Link className="font-medium text-stone-900 hover:underline" href={`/chords/${o.shape.chord.slug}`}>{o.shape.chord.symbol}</Link>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {kinds.length > 0 && (
        <section>
          <h2 className="mb-1 font-display text-2xl font-semibold tracking-tight">Chords that can stand in for it</h2>
          <p className="mb-6 text-stone-600">Hear each one against {chord.symbol} to decide whether it fits your song.</p>
          {kinds.map((kind) => (
            <div key={kind} className="mb-8">
              <h3 className="font-semibold text-stone-900">{KIND_HEADINGS[kind].title}</h3>
              <p className="mb-3 text-sm text-stone-600">{KIND_HEADINGS[kind].blurb}</p>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {subs.filter((s) => s.kind === kind).map((s) => (
                  <ChordCard key={s.entry.chord.slug} entry={s.entry}>
                    <div className="flex flex-wrap justify-center gap-1">
                      <DifficultyBadge difficulty={s.entry.voicings[0].difficulty} />
                      {s.entry.voicings[0].score < easiest && (
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">Easier to play</span>
                      )}
                    </div>
                    <p className="text-center text-sm text-stone-600">{s.why}</p>
                    <p className="text-center text-xs text-stone-500">Shares {s.shared.join(', ')}</p>
                  </ChordCard>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
