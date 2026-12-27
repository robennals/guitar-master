import type { FullTab, SongMeta, TabPart } from './types';

/** A part of a song's full tab to practise by itself, as a song page's `<PracticeTab>` asks for it. */
export interface TabSlice {
  arrangement: string;
  part: string;
  /** Bars of the part, from 1: "3" or "3-4". Left out for all of it. */
  bars?: string;
}

function barsOf(tex: string): string[] {
  return tex.split('|').map((bar) => bar.trim()).filter(Boolean);
}

export function partOf(tab: FullTab, id: string): TabPart {
  const part = tab.parts.find((p) => p.id === id);
  if (!part) throw new Error(`There's no part "${id}" in the full tab, only ${tab.parts.map((p) => p.id).join(', ')}`);
  return part;
}

/** The whole song, with each part labelled where it starts. */
export function fullTabTex(tab: FullTab): string {
  const parts = tab.parts.map(({ title, tex }) => `\\section "${title}" ${barsOf(tex).join(' | ')} |`);
  return `${tab.setup} . ${parts.join(' ')}`;
}

/** The id of the element on a song's page that holds an arrangement's full tab. */
export function fullTabAnchor(arrangement: string): string {
  return `full-tab-${arrangement}`;
}

export function fullTabOf(song: SongMeta, arrangement: string): FullTab {
  const tab = song.arrangements.find((a) => a.id === arrangement)?.fullTab;
  if (!tab) throw new Error(`There's no arrangement "${arrangement}" with a full tab`);
  return tab;
}

/** One part of the song, or a few bars of it, cut from the full tab so the two always match. */
export function practiceTab(song: SongMeta, slice: TabSlice): { tex: string; hand?: string } {
  const tab = fullTabOf(song, slice.arrangement);
  const part = partOf(tab, slice.part);
  const { from, to } = barRange(part, slice.bars);
  const bars = barsOf(part.tex).slice(from - 1, to);
  return { tex: `${tab.setup} . ${bars.join(' | ')} |`, hand: part.hand ?? tab.hand };
}

/** The first and last bar, from 1, that `bars` asks for: "3", "3-4", or all of them if it's left out. */
export function barRange(part: TabPart, bars?: string): { from: number; to: number } {
  const count = barsOf(part.tex).length;
  const range = bars ?? `1-${count}`;
  const [, first, last = first] = /^(\d+)(?:-(\d+))?$/.exec(range) ?? [];
  const [from, to] = [Number(first), Number(last)];
  if (!(from >= 1 && from <= to && to <= count)) throw new Error(`Bars "${range}" aren't in part "${part.id}", which has ${count}`);
  return { from, to };
}

/** The props of each `<tag ... />` in a song's body. */
function tagsIn(body: string, tag: string): Record<string, string>[] {
  return [...body.matchAll(new RegExp(`<${tag}\\b([\\s\\S]*?)/>`, 'g'))].map(([, props]) =>
    Object.fromEntries([...props.matchAll(/(\w+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
  );
}

/** What's wrong with a song's full tabs, or with where its page shows them. */
export function fullTabErrors(song: SongMeta): string[] {
  const errors: string[] = [];
  const shown = tagsIn(song.body, 'FullTab').map((t) => t.arrangement ?? '');
  for (const { id, fullTab } of song.arrangements) {
    if (song.publicDomain && !fullTab) errors.push(`"${id}" needs a fullTab, because the song is in the public domain`);
    if (!song.publicDomain && fullTab) errors.push(`"${id}" has a fullTab, which only a song with publicDomain can`);
    if (fullTab && !shown.includes(id)) errors.push(`The page never shows <FullTab arrangement="${id}" />`);
    // A setting changed partway through would be lost when a later bar is practised alone.
    for (const p of fullTab?.parts ?? [])
      if (/\\\w|(?:^|\s):\d/.test(p.tex)) errors.push(`Part "${p.id}" of "${id}" changes a setting: put it in setup, and write out each note's length`);
  }
  const attempts = [
    ...shown.map((id) => () => fullTabTex(fullTabOf(song, id))),
    ...tagsIn(song.body, 'PracticeTab').map((t) => () => practiceTab(song, { arrangement: t.arrangement ?? '', part: t.part ?? '', bars: t.bars })),
  ];
  for (const attempt of attempts) {
    try {
      attempt();
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  return errors;
}
