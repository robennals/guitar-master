import type * as AlphaTabModule from '@coderline/alphatab';
import type { AlphaTab } from './alphatab';

/** Settings that last until they're changed, and what they are if a tab never says. */
const LASTING = [
  { setting: /\\ts\s+\d+\s+\d+/g, usual: '\\ts 4 4' },
  { setting: /\\tf\s+\S+/g, usual: '\\tf none' },
  { setting: /\\ks\s+\S+/g, usual: '\\ks c' },
];

/** Where the bars start: a lone dot ends the settings for the whole piece. */
export function barsStart(tex: string): number {
  const header = /(?:^|\s)\.\s/.exec(tex);
  return header ? header.index + header[0].length : 0;
}

/** Splits bars at their barlines, leaving alone any | inside a label. */
function splitBars(tex: string): string[] {
  return (tex.match(/(?:'[^']*'|"[^"]*"|[^|])+/g) ?? []).filter((bar) => bar.trim());
}

/**
 * Writes the first bar out again after the last, so that someone going round a
 * loop can see what's coming. It's only drawn: playing stops where it starts (`endTick`).
 */
export function withLoopPreview(tex: string): string {
  const at = barsStart(tex);
  const header = tex.slice(0, at);
  const [first, ...later] = splitBars(tex.slice(at));
  // Anything a later bar changed has to be changed back.
  const restored = LASTING.flatMap(({ setting, usual }) => {
    if (!later.some((bar) => bar.match(setting)) || first.match(setting)) return [];
    return header.match(setting)?.at(-1) ?? usual;
  });
  return `${header}${[first, ...later].join('|')} | ${[...restored, first].join(' ')} |`;
}

/** Draws the preview as going back to bar 1, after the end of the tab. The caller has `score.finish` take this in. */
export function markLoopPreview(at: AlphaTab, score: AlphaTabModule.model.Score): void {
  const preview = score.masterBars.length - 1;
  score.masterBars[preview].customBarNumber = 1;
  for (const { bars } of score.tracks.flatMap((t) => t.staves)) {
    bars[preview - 1].barLineRight = at.model.BarLineStyle.LightHeavy;
    bars[preview].barLineRight = at.model.BarLineStyle.Regular;
  }
}
