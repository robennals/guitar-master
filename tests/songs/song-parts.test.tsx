import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { CatalogProvider } from '@/components/CatalogProvider';
import { buildCatalog } from '@/content/catalog';
import { ProgressProvider } from '@/progress/ProgressProvider';
import { SongParts } from '@/app/songs/[id]/SongParts';
import { makeContent } from '../helpers/content';

// The real save actions reach the database; rendering never calls them.
vi.mock('@/app/actions/progress', () => ({ importGuestProgress: vi.fn(), saveProgressChange: vi.fn() }));

test("each way to play a song links only to its own tabs; depths link to none", () => {
  const content = makeContent({ a: [], b: [] }, [{
    id: 's',
    arrangements: [
      { id: 'strum', title: 'Strummed', requires: ['a'], tabs: [{ label: 'Chord sheet', url: 'https://example.com/chords' }] },
      { id: 'solo', title: 'The solo', requires: ['b'], tabs: [{ label: 'Solo tab', url: 'https://example.com/solo' }] },
    ],
    depths: { understand: ['a'], improvise: [], write: [], byEar: [] },
  }]);
  const html = renderToStaticMarkup(
    <CatalogProvider catalog={buildCatalog(content)}>
      <ProgressProvider account={null}><SongParts songId="s" newChords={{ strum: ['D6/9'], solo: [] }} /></ProgressProvider>
    </CatalogProvider>,
  );
  const cards = html.split('<li class="rounded-2xl').slice(1);
  expect(cards).toHaveLength(3);
  expect(cards[0]).toContain('href="https://example.com/chords"');
  expect(cards[0]).not.toContain('example.com/solo');
  expect(cards[1]).toContain('Full tab: Solo tab ↗');
  expect(cards[1]).not.toContain('example.com/chords');
  expect(cards[2]).not.toContain('Full tab');
  // Chords no lesson teaches are named on the way to play that needs them.
  expect(cards[0]).toContain('D6/9');
  expect(cards[1]).not.toContain('New chords');
});
