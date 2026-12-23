import type * as AlphaTabModule from '@coderline/alphatab';

/** alphaTab's ticks in a quarter note. */
export const TICKS_PER_QUARTER = 960;
/** alphaTab's number for eighths with a swing: long, short. */
const TRIPLET_8TH = 2;
/** Room for the shortest note in an exercise: a number, and the strum arrow beside it if there are any. */
const SHORTEST_NOTE_WIDTH = 28;
const SHORTEST_STRUM_WIDTH = 36;
/** Slow exercises still get this much room for a quarter note, so they don't look cramped. */
const MIN_QUARTER_WIDTH = 56;
/** What's drawn at the start of the count-in bar, on top of the time it lasts. */
const CLEF_AND_TIME_WIDTH = 52;
/** From a barline to the first note after it. If the time signature changes along the way, there has to be room for that too. */
const AFTER_BARLINE = 20;
const AFTER_BARLINE_AND_TIME = 46;
/** From a note to the barline after it, at least. */
const BEFORE_BARLINE = 18;

/** How an exercise is laid out, before scaling. It's the same all through, so a steady beat is a steady distance. */
export interface TimeSpacing {
  perTick: number;
  /** From each barline to where a note on beat 1 goes. */
  afterBarline: number;
}

export function timeSpacing(score: AlphaTabModule.model.Score): TimeSpacing {
  const [first, ...rest] = score.masterBars;
  const changesTime = rest.some((bar, i) => !sameTime(bar, i === 0 ? first : rest[i - 1]));
  const afterBarline = changesTime ? AFTER_BARLINE_AND_TIME : AFTER_BARLINE;
  let perTick = MIN_QUARTER_WIDTH / TICKS_PER_QUARTER;
  for (const beat of beatsOf(score)) {
    // Grace notes take no time of their own.
    if (beat.graceType !== 0 || beat.isEmpty || beat.displayDuration <= 0) continue;
    const toNextNote = beat.brushType === 0 ? SHORTEST_NOTE_WIDTH : SHORTEST_STRUM_WIDTH;
    const room = beat.isLastOfVoice ? Math.max(toNextNote, afterBarline + BEFORE_BARLINE) : toNextNote;
    // A swung eighth comes late, so it's shorter.
    perTick = Math.max(perTick, room / (beat.displayDuration - (playedAt(beat) - beat.displayStart)));
  }
  return { perTick, afterBarline };
}

function sameTime(a: AlphaTabModule.model.MasterBar, b: AlphaTabModule.model.MasterBar): boolean {
  return a.timeSignatureNumerator === b.timeSignatureNumerator && a.timeSignatureDenominator === b.timeSignatureDenominator;
}

/**
 * Draws every note at a distance in proportion to when it's played, so a
 * cursor crosses the tab at one steady speed. alphaTab otherwise sizes each
 * bar to fit its notes, and squeezes them together to make room at the barline.
 */
export function spaceByTime(score: AlphaTabModule.model.Score): void {
  const { perTick, afterBarline } = timeSpacing(score);
  score.masterBars.forEach((masterBar, i) => {
    const width = masterBar.calculateDuration() * perTick + (i === 0 ? CLEF_AND_TIME_WIDTH : 0);
    // alphaTab reads the bar's own width when one staff is shown, and the master bar's when there are several.
    masterBar.displayWidth = width;
    for (const track of score.tracks)
      for (const staff of track.staves) {
        staff.bars[i].displayWidth = width;
        // The empty count-in bar has no notes to place.
        if (i > 0) staff.bars[i].noteOffset = (beat) => afterBarline + playedAt(beat) * perTick;
      }
  });
}

/** When a beat is played, in ticks from the start of its bar. Swung eighths are written evenly, but the second comes late. */
function playedAt(beat: AlphaTabModule.model.Beat): number {
  const written = beat.displayStart;
  const swung = beat.voice.bar.masterBar.tripletFeel === TRIPLET_8TH && written % TICKS_PER_QUARTER === TICKS_PER_QUARTER / 2;
  return swung ? written + TICKS_PER_QUARTER / 6 : written;
}

function* beatsOf(score: AlphaTabModule.model.Score) {
  for (const track of score.tracks)
    for (const staff of track.staves) for (const bar of staff.bars) for (const voice of bar.voices) yield* voice.beats;
}
