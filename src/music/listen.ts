import type { Hearing } from './pitch';

/**
 * Grading a learner's playing against a tab, note by note, from what the
 * microphone heard while the cursor moved through it.
 */

/** hit: played right (green). close: nearly, or not clearly heard (blue). miss: not heard (red). */
export type Grade = 'hit' | 'close' | 'miss';

export interface ExpectedNote {
  /** alphaTab's id for the note, to find where it's drawn. */
  id: number;
  midi: number;
  /** When the note should be played, in alphaTab ticks (960 to a quarter note). */
  startTick: number;
  endTick: number;
  /** Played together with other notes, so judged from the spectrum rather than a single pitch. */
  inChord: boolean;
  /** The same note in other octaves, where the chord has it. */
  octaves: number[];
}

/** The parts of an alphaTab score needed to list the notes to play. */
interface ScoreNotes {
  tracks: { staves: { bars: { voices: { beats: BeatNotes[] }[] }[] }[] }[];
}
interface BeatNotes {
  absolutePlaybackStart: number;
  playbackDuration: number;
  notes: { id: number; realValue: number; isDead: boolean; isTieDestination: boolean }[];
}

/**
 * Every note the learner should play in the first track, in order. Tied-on
 * notes carry on sounding rather than being played again, and dead (muted)
 * notes have no pitch, so neither is listened for.
 */
export function expectedNotes(score: ScoreNotes): ExpectedNote[] {
  const notes: ExpectedNote[] = [];
  for (const staff of score.tracks[0]?.staves ?? []) {
    for (const bar of staff.bars) {
      for (const voice of bar.voices) {
        for (const beat of voice.beats) {
          const played = beat.notes.filter((n) => !n.isDead && !n.isTieDestination);
          for (const n of played) {
            notes.push({
              id: n.id,
              midi: n.realValue,
              startTick: beat.absolutePlaybackStart,
              endTick: beat.absolutePlaybackStart + beat.playbackDuration,
              inChord: played.length > 1,
              octaves: played.map((other) => other.realValue).filter((midi) => midi !== n.realValue && midi % 12 === n.realValue % 12),
            });
          }
        }
      }
    }
  }
  return notes.sort((a, b) => a.startTick - b.startTick);
}

/** How well one moment of audio matches a note: exactly, nearly, or not at all. */
export type Match = 'exact' | 'near' | null;

/** How strict grading is, chosen by the learner. */
export type Strictness = 'relaxed' | 'normal' | 'strict';

export interface GradingRules {
  /** How far (in semitones) a single note may be from the written pitch and still be exact. */
  pitchTolerance: number;
  /** What the right note in the wrong octave counts as. */
  octave: Match;
  /** How strongly a chord note must show, against the loudest note heard, to be exact, and to be near. */
  chordExact: number;
  chordNear: number;
  /** How early or late (in ms) a note may be played and still count. */
  slackMs: number;
  /** Moments of exact match needed for a note to count as played, so one stray moment isn't enough. */
  hitsNeeded: number;
}

export const STRICTNESS: Record<Strictness, GradingRules> = {
  relaxed: { pitchTolerance: 0.5, octave: 'exact', chordExact: 0.25, chordNear: 0.1, slackMs: 250, hitsNeeded: 2 },
  normal: { pitchTolerance: 0.5, octave: 'near', chordExact: 0.35, chordNear: 0.15, slackMs: 160, hitsNeeded: 2 },
  strict: { pitchTolerance: 0.3, octave: null, chordExact: 0.45, chordNear: 0.2, slackMs: 100, hitsNeeded: 3 },
};

/**
 * Whether `heard` holds `note`.
 *
 * When one clear pitch is heard, a single note must be within the rules'
 * pitch tolerance to count as exact; a semitone off counts as near, and the
 * same note in another octave counts as the rules say.
 *
 * Chord notes, and single notes heard over other strings still ringing (so
 * with no one clear pitch), are judged by how strongly the note's pitch
 * shows against the loudest note heard. A chord note doubled in another octave
 * counts if either is heard: the higher one's overtones are all the lower one's
 * too, so the lower one can't be told apart from it.
 */
export function judge(note: ExpectedNote, heard: Hearing, rules: GradingRules = STRICTNESS.normal): Match {
  const clear = heard.pitch && heard.pitch.clarity >= 0.75 ? heard.pitch : null;
  if (note.inChord || !clear) {
    const strength = Math.max(...[note.midi, ...note.octaves].map((midi) => heard.strength(midi)));
    if (strength >= rules.chordExact) return 'exact';
    if (strength >= rules.chordNear) return 'near';
    return null;
  }
  const off = clear.midi - note.midi;
  if (Math.abs(off) < rules.pitchTolerance) return 'exact';
  if (Math.abs(off) < 1.5) return 'near';
  const octaves = Math.round(off / 12);
  if (octaves !== 0 && Math.abs(off - octaves * 12) < rules.pitchTolerance) return rules.octave;
  return null;
}

/**
 * Grades notes as audio comes in. A note turns green as soon as it's clearly
 * heard; otherwise it's graded once the cursor has passed it.
 *
 * `slack` (in ticks) is how early or late a note may be played and still
 * count: people anticipate the cursor a little, and the microphone adds delay.
 * `rules` can change between calls, so a new strictness applies at once.
 */
export class Grader {
  readonly grades = new Map<number, Grade>();
  private readonly exact = new Map<number, number>();
  private readonly near = new Map<number, number>();

  constructor(
    readonly notes: ExpectedNote[],
    public rules: GradingRules = STRICTNESS.normal,
  ) {}

  /** Starts a fresh run through the tab. */
  reset(): void {
    this.grades.clear();
    this.exact.clear();
    this.near.clear();
  }

  /** Records what was heard at `tick`. Returns true if any grade changed. */
  hear(tick: number, slack: number, heard: Hearing): boolean {
    let changed = false;
    for (const note of this.notes) {
      if (note.startTick - slack > tick) break;
      if (tick > note.endTick + slack || this.grades.has(note.id)) continue;
      const match = judge(note, heard, this.rules);
      if (match === 'exact') {
        const count = (this.exact.get(note.id) ?? 0) + 1;
        this.exact.set(note.id, count);
        if (count >= this.rules.hitsNeeded) {
          this.grades.set(note.id, 'hit');
          changed = true;
        }
      } else if (match === 'near') {
        this.near.set(note.id, (this.near.get(note.id) ?? 0) + 1);
      }
    }
    return changed;
  }

  /** Grades every note the cursor has passed by more than `slack` at `tick`. Returns true if any grade changed. */
  settle(tick: number, slack: number): boolean {
    let changed = false;
    for (const note of this.notes) {
      if (note.endTick + slack >= tick) continue;
      if (this.grades.has(note.id)) continue;
      const exact = this.exact.get(note.id) ?? 0;
      const near = this.near.get(note.id) ?? 0;
      this.grades.set(note.id, exact > 0 || near >= this.rules.hitsNeeded ? 'close' : 'miss');
      changed = true;
    }
    return changed;
  }

  /** How many notes got each grade so far. */
  tally(): Record<Grade, number> {
    const counts = { hit: 0, close: 0, miss: 0 };
    for (const grade of this.grades.values()) counts[grade]++;
    return counts;
  }
}
