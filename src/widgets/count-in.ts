import type * as AlphaTabModule from '@coderline/alphatab';
import type { AlphaTab } from './alphatab';

/** The channel alphaTab plays percussion on, whatever guitar is chosen, and the sound it uses for the metronome. */
const PERCUSSION_CHANNEL = 9;
const CLICK_KEY = 33;

/**
 * Puts an empty bar at the start of some tab, to count in on. The time
 * signature goes in it too, so the notes follow at an even spacing.
 *
 * alphaTab has a count-in of its own, but it isn't drawn, and the sound stops
 * for a moment between it and the tab.
 */
export function withCountInBar(tex: string): string {
  // A lone dot ends the settings for the whole piece; the bars come after it.
  const bars = /(?:^|\s)\.\s/.exec(tex);
  const at = bars ? bars.index + bars[0].length : 0;
  return `${tex.slice(0, at)}| ${tex.slice(at)}`;
}

/** Leaves the count-in bar out of the bar numbering, so bar 1 is still the first bar of the exercise, and hides the rest alphaTab draws in it. */
export function blankCountInBar(at: AlphaTab, score: AlphaTabModule.model.Score, settings: AlphaTabModule.Settings): void {
  const [countIn, first] = score.masterBars;
  for (const { staves } of score.tracks) {
    for (const { beats } of staves.flatMap((staff) => staff.bars[0].voices)) {
      for (const beat of beats) {
        beat.style = new at.model.BeatStyle();
        const { BeatSubElement } = at.model;
        for (const rest of [BeatSubElement.StandardNotationRests, BeatSubElement.GuitarTabRests]) beat.style.colors.set(rest, new at.model.Color(0, 0, 0, 0));
      }
    }
  }
  countIn.customBarNumberText = '';
  first.customBarNumber = 1;
  score.finish(settings);
}

/** Where the exercise begins, after the count-in bar, in alphaTab's ticks. */
export function countInTicks(score: AlphaTabModule.model.Score): number {
  return score.masterBars[1].start;
}

/** Where the exercise ends, in ticks. */
export function endTick(score: AlphaTabModule.model.Score): number {
  const last = score.masterBars[score.masterBars.length - 1];
  return last.start + last.calculateDuration();
}

/** When each beat of the count-in bar falls, in ticks. */
export function countInBeats(score: AlphaTabModule.model.Score): number[] {
  const beats = score.masterBars[0].timeSignatureNumerator;
  return Array.from({ length: beats }, (_, i) => (i * countInTicks(score)) / beats);
}

/** Adds the count-in's clicks to the music. With the metronome on, only one of the two clicks sounds on each beat, because the sound cuts itself off. */
export function addClicks(at: AlphaTab, midi: AlphaTabModule.midi.MidiFile, score: AlphaTabModule.model.Score): void {
  // Without choosing the drum sounds, the channel plays a part of the guitar's recordings that isn't loaded.
  midi.addEvent(new at.midi.ProgramChangeEvent(0, 0, PERCUSSION_CHANNEL, 0));
  for (const tick of countInBeats(score)) {
    midi.addEvent(new at.midi.NoteOnEvent(0, tick, PERCUSSION_CHANNEL, CLICK_KEY, 95));
    midi.addEvent(new at.midi.NoteOffEvent(0, tick + 120, PERCUSSION_CHANNEL, CLICK_KEY, 95));
  }
}

/**
 * Where to play from, to carry on from `tick`. With the count-in on, that's
 * a bar earlier: the empty bar at the start, or in the middle of the tab the
 * bar before, to get your hands ready.
 */
export function playFrom(tick: number, countIn: boolean, musicStart: number): number {
  return countIn ? Math.max(0, tick - musicStart) : Math.max(tick, musicStart);
}
