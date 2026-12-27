import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { CatalogProvider } from '@/components/CatalogProvider';
import { buildCatalog } from '@/content/catalog';
import { ProgressProvider } from '@/progress/ProgressProvider';
import { SongListView, type SongSection } from '@/app/songs/SongListView';
import { songComponents } from '@/app/songs/[id]/song-tabs';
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

const tune = {
  id: 'tune', title: 'The tune', requires: ['a'], tabs: [],
  fullTab: {
    setup: '\\tempo 90 \\ts 3 4', hand: 'fret 1', speed: 70,
    parts: [{ id: 'verse', title: 'Verse', tex: '0.1.2{d} | 1.1.2{d} |' }, { id: 'chorus', title: 'Chorus', tex: '3.1.2{d} |' }],
  },
};
const origin = 'Printed in 1700';

test('a song nobody owns leads to its full tab on the page, and its tab stays out of the catalog', () => {
  const content = makeContent({ a: [] }, [{ id: 's', arrangements: [tune], publicDomain: { collection: 'traditional', origin } }]);
  const catalog = buildCatalog(content);
  expect(JSON.stringify(catalog)).not.toContain('tempo');
  const html = renderToStaticMarkup(
    <CatalogProvider catalog={catalog}>
      <ProgressProvider account={null}><SongParts songId="s" newChords={{ tune: [] }} /></ProgressProvider>
    </CatalogProvider>,
  );
  expect(html).toContain('href="#full-tab-tune"');
  expect(html).not.toContain('↗');
});

test('a song page can play the whole song, a part of it, or a backing to improvise over', () => {
  const song = makeContent({ a: [] }, [{ id: 's', title: 'Old Tune', arrangements: [tune], publicDomain: { collection: 'traditional', origin } }]).songs.get('s')!;
  const { FullTab, PracticeTab } = songComponents(song);
  const whole = renderToStaticMarkup(<FullTab arrangement="tune" />);
  expect(whole).toContain('id="full-tab-tune"');
  expect(whole).toContain('Old Tune: the whole thing');
  expect(whole).toContain('70%');
  const part = renderToStaticMarkup(<PracticeTab title="Just the chorus" arrangement="tune" part="chorus" />);
  expect(part).toContain('Just the chorus');
  expect(part).toContain('60%');
  expect(part).toContain('Listen');
  expect(renderToStaticMarkup(<PracticeTab title="Backing" arrangement="tune" part="verse" backing />)).not.toContain('Listen');
});

test('the song list keeps songs with full tabs in their own section, under the kind of song they are', () => {
  const content = makeContent({ a: [] }, [
    { id: 'modern', title: 'Modern Song' },
    { id: 'old', title: 'Old Tune', arrangements: [tune], publicDomain: { collection: 'carols', origin } },
  ]);
  const list = (section: SongSection) =>
    renderToStaticMarkup(
      <CatalogProvider catalog={buildCatalog(content)}>
        <ProgressProvider account={null}><SongListView section={section} /></ProgressProvider>
      </CatalogProvider>,
    );
  expect(list('modern')).toContain('Modern Song');
  expect(list('modern')).not.toContain('Old Tune');
  expect(list('full-tabs')).toContain('Christmas carols');
  expect(list('full-tabs')).toContain('Old Tune');
  expect(list('full-tabs')).not.toContain('Modern Song');
});
