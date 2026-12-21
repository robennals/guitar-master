'use client';
import { useState } from 'react';
import { chordBook, entryFor, lookUpChord, type BookEntry } from '@/chords/book';
import { QUALITY_IDS, ROOTS, type Chord } from '@/chords/theory';
import { SearchBox } from '@/components/SearchBox';
import { matchesSearch } from '@/lib/search';
import { ChordCard } from './ChordCard';

const MAX_RESULTS = 36;

const ascii = (text: string) => text.replace(/♯/g, '#').replace(/♭/g, 'b');

/** Aliases that only mean something in their exact case ("CM7" is Cmaj7, "Cm7" is not) — search ignores case, so leave them out. */
const CASE_SENSITIVE = new Set(['M', 'M7']);

function searchFields(c: Chord): string[] {
  const aliases = c.quality.aliases.filter((a) => !CASE_SENSITIVE.has(a));
  const fields = [c.symbol, c.name, ...aliases.map((a) => c.root.name + a)];
  if (c.root.alias) fields.push(c.root.alias + c.quality.symbol, `${c.root.alias} ${c.quality.name}`);
  return [...fields, ...fields.map(ascii)];
}

/** What a search finds: the exact chord typed, if any, then every chord whose names contain the words. */
function search(query: string): BookEntry[] {
  const exact = lookUpChord(query);
  const rest = [...chordBook().values()].filter((e) => e !== exact && matchesSearch(query, searchFields(e.chord)));
  return exact ? [exact, ...rest] : rest;
}

export function ChordBookView() {
  const [query, setQuery] = useState('');
  const [rootPc, setRootPc] = useState(0);
  const results = query.trim() ? search(query) : null;

  return (
    <div className="space-y-8">
      <SearchBox value={query} onChange={setQuery} label="Find a chord, e.g. F#m7, Bb or sus4" />
      {results ? (
        <section>
          {results.length === 0 ? (
            <p className="text-stone-500">No chords match “{query.trim()}”.</p>
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {results.slice(0, MAX_RESULTS).map((e) => <ChordCard key={e.chord.slug} entry={e} />)}
              </ul>
              {results.length > MAX_RESULTS && (
                <p className="mt-4 text-sm text-stone-500">Showing {MAX_RESULTS} of {results.length} — type more to narrow it down.</p>
              )}
            </>
          )}
        </section>
      ) : (
        <section>
          <div role="group" aria-label="Root note" className="mb-6 flex flex-wrap gap-2">
            {ROOTS.map((r) => (
              <button
                key={r.slug}
                type="button"
                aria-pressed={r.pc === rootPc}
                onClick={() => setRootPc(r.pc)}
                className={`min-w-12 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${r.pc === rootPc ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-100'}`}
              >
                {r.name}
                {r.alias && <span className={`ml-1 text-xs ${r.pc === rootPc ? 'text-stone-300' : 'text-stone-400'}`}>/{r.alias}</span>}
              </button>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {QUALITY_IDS.map((q) => {
              const e = entryFor(rootPc, q);
              return <ChordCard key={e.chord.slug} entry={e} />;
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
