/**
 * How the fretting hand plays a tab, which its numbers don't show: around a
 * chord that stays down, one finger to each fret, or something else. Every tab
 * says so above it. docs/content-guide.md lists what `hand` can be.
 */

const FIXED: Record<string, string> = {
  open: 'Open strings: nothing to press',
  strum: 'Strumming chords',
  chord: 'Picking around a chord you hold',
  shape: 'One hand shape that moves',
  any: 'Any finger you like',
  slide: 'With a slide',
  tap: 'Both hands on the neck',
};

const FRETS = /^(chord, then )?frets? (\d+(?:, \d+)*)$/;

/** The frets the index finger sits at, for "fret 5", "fret 1, 5" and "chord, then fret 1". */
function indexFrets(hand: string): number[] {
  return FRETS.exec(hand)?.[2].split(', ').map(Number) ?? [];
}

/** What to show the learner for a `hand`, or null if it isn't one. */
export function handText(hand: string): string | null {
  if (Object.hasOwn(FIXED, hand)) return FIXED[hand];
  const frets = indexFrets(hand);
  if (!frets.length) return null;
  const where = `One finger per fret, index finger at fret ${frets.join(', then ')}`;
  return hand.startsWith('chord') ? `A chord you hold, then: ${where[0].toLowerCase()}${where.slice(1)}` : where;
}

/** Picked notes in a tab, one at a time: what the hand has to find for itself. Strums and stacks aren't included. */
export function pickedFrets(tex: string): number[] {
  const music = tex.replace(/'[^']*'/g, '').replace(/\([^()]*\)/g, ' ').replace(/\\tuning\s*\([^)]*\)|\\ts \d+ \d+|\\tempo \d+/g, ' ');
  return [...music.matchAll(/(?<![\w.])(\d+)\.[1-6](?=[.{\s]|$)/g)].map((m) => Number(m[1]));
}

/** How a tab is played when its notes leave no doubt, or null when the lesson has to say. */
export function obviousHand(tex: string): string | null {
  const music = tex.replace(/'[^']*'/g, '');
  if (pickedFrets(tex).some((f) => f > 0)) return null;
  const strummed = /\{[^}]*\bb[du]\b/.test(music);
  if (strummed) return 'strum';
  const stacked = [...music.matchAll(/\(([^()]*)\)\.\d/g)].some(([, notes]) => /(?:^|\s)[1-9]\d*\.\d/.test(notes));
  return stacked ? null : 'open';
}

/** What's wrong with a tab's `hand`, or null. */
export function handProblem(tex: string, hand: string | undefined): string | null {
  if (hand === undefined) return obviousHand(tex) ? null : 'needs hand="…", to say how the fretting hand plays it';
  if (!handText(hand)) return `has hand="${hand}", which isn't one of the ways to say it`;
  const starts = indexFrets(hand);
  if (!starts.length || hand.startsWith('chord')) return null;
  // The index and little fingers can each reach one fret further.
  const outside = pickedFrets(tex).filter((f) => f > 0 && !starts.some((start) => f >= start - 1 && f <= start + 4));
  return outside.length ? `has hand="${hand}", but fret ${outside[0]} is out of reach from there` : null;
}
