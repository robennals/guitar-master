'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { SearchBox } from '@/components/SearchBox';
import { matchesSearch } from '@/lib/search';
import { isStyle, numeralsText, PROGRESSIONS, STYLE_IDS, STYLES, type Progression } from '@/progressions/book';
import { ProgressionCard } from './ProgressionCard';

function searchFields(s: Progression): string[] {
  const numerals = numeralsText(s);
  return [
    s.name, s.feel, numerals, numerals.replace(/♭/g, 'b'),
    ...s.styles.map((id) => STYLES[id].label),
    ...s.songs.flatMap((song) => [song.title, song.artist]),
  ];
}

/** Every progression, narrowed by musical style (kept in the URL) and by search. */
export function ProgressionBookView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const styleParam = params.get('style');
  const style = styleParam && isStyle(styleParam) ? styleParam : null;
  const shown = PROGRESSIONS.filter((s) => (!style || s.styles.includes(style)) && matchesSearch(query, searchFields(s)));

  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-stone-900 text-white shadow-sm' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900 hover:ring-stone-300'}`;

  return (
    <div>
      <SearchBox value={query} onChange={setQuery} label="Find a progression, song or feel" />
      <div role="group" aria-label="Musical style" className="mt-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={!style} className={chip(!style)} onClick={() => router.replace(pathname, { scroll: false })}>All styles</button>
        {STYLE_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={style === id} className={chip(style === id)} onClick={() => router.replace(`${pathname}?style=${id}`, { scroll: false })}>
            {STYLES[id].label}
          </button>
        ))}
      </div>
      {style && <p className="mt-5 max-w-3xl text-stone-700">{STYLES[style].blurb}</p>}
      {shown.length === 0 ? (
        <p className="mt-6 text-stone-500">No progressions match “{query.trim()}”{style ? ` in ${STYLES[style].label}` : ''}.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => <ProgressionCard key={s.slug} progression={s} />)}
        </ul>
      )}
    </div>
  );
}
