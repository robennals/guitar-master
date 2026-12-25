import { OPEN_STRINGS_MIDI, type ChordSpec } from './chords';
import { DOUBTFUL_STRENGTH, LOWEST_MIDI, type Hearing } from './pitch';

/** Moments in a row a chord must be heard for, so one stray moment isn't enough. */
const MOMENTS_NEEDED = 3;
/**
 * The highest note looked for: the 3rd fret of the high E string. Going higher would find major thirds
 * that aren't played, because a low string's fifth harmonic is one: low E's is the G♯ just above this.
 */
const HIGHEST_CHORD_MIDI = 67;

/**
 * Counts changes between two chords from what the microphone hears.
 *
 * Chords are given as pitch classes (0 = C … 11 = B), so any way of playing
 * them counts. A change is counted when every note of the other chord is
 * heard, so one with a dead string that no other string doubles doesn't score.
 * Whichever chord comes first is the starting point, not a change.
 */
export class ChangeCounter {
  /** Clean changes so far. */
  count = 0;
  /** Which chord was last heard: 0 or 1, or null before the first. */
  current: 0 | 1 | null = null;
  private candidate: 0 | 1 | null = null;
  private moments = 0;

  constructor(private readonly chords: readonly [ReadonlySet<number>, ReadonlySet<number>]) {}

  /** Takes in one moment of audio. Returns true if the chord being played changed. */
  hear(heard: Hearing): boolean {
    const now = this.whichChord(heard);
    this.moments = now !== null && now === this.candidate ? this.moments + 1 : 1;
    this.candidate = now;
    if (now === null || now === this.current || this.moments < MOMENTS_NEEDED) return false;
    if (this.current !== null) this.count++;
    this.current = now;
    return true;
  }

  private whichChord(heard: Hearing): 0 | 1 | null {
    const strengths = Array.from({ length: 12 }, (_, pc) => strengthOfPitchClass(heard, pc));
    const [a, b] = this.chords;
    if (isPlaying(strengths, a, b)) return 0;
    if (isPlaying(strengths, b, a)) return 1;
    return null;
  }
}

/** Loudness must rise by this much from its quietest since the last strum to be a new one, rather than the same one ringing on. */
const NEW_STRUM_RISE = 1.4;
/** Moments to let go by at the start of a strum, while the last one is still in what the microphone heard. */
const MOMENTS_OF_ATTACK = 4;
/** Moments in a row every note must be heard for, and how long a strum gets to manage it. */
const CLEAN_MOMENTS_NEEDED = 5;
const MOMENTS_TO_SETTLE = 16;

/** Picks out strums of one chord shape from what the microphone hears, and says which of its strings didn't ring. */
export class StrumCounter {
  /** The strings that play each note of the chord, whichever octave: a string another one doubles can't be told apart from it. */
  private readonly notes: { strings: number[]; midis: number[]; heard: number }[] = [];
  /** Open strings the chord leaves out, whose note isn't in it: if one is heard, the strum caught a string it shouldn't have. */
  private readonly strays: { string: number; midi: number; heard: number }[];
  private quietest = 0;
  /** Moments since the strum now being judged began, or null when there isn't one. */
  private sinceStart: number | null = null;
  private cleanMoments = 0;

  constructor(spec: ChordSpec) {
    spec.strings.forEach((fret, string) => {
      if (fret === 'x') return;
      const midi = OPEN_STRINGS_MIDI[string] + fret;
      if (midi > HIGHEST_CHORD_MIDI) return;
      const same = this.notes.find((n) => n.midis[0] % 12 === midi % 12);
      if (same) {
        same.strings.push(string);
        same.midis.push(midi);
      } else this.notes.push({ strings: [string], midis: [midi], heard: 0 });
    });
    this.strays = spec.strings.flatMap((fret, string) => {
      const midi = OPEN_STRINGS_MIDI[string];
      return fret === 'x' && !this.notes.some((n) => n.midis[0] % 12 === midi % 12) ? [{ string, midi, heard: 0 }] : [];
    });
  }

  /**
   * Takes in one moment of audio and its loudness. Once it's clear how a strum
   * went, returns the strings (0 = low E) that weren't heard, and those that shouldn't have been: none of either if it was clean.
   */
  hear(heard: Hearing, level: number): { missing: number[]; stray: number[] } | null {
    if (this.sinceStart === null) {
      if (level <= this.quietest * NEW_STRUM_RISE) {
        this.quietest = Math.min(this.quietest, level);
        return null;
      }
      // Silence comes back as no notes at all.
      if (this.notes.every((n) => strongestOf(heard, n.midis) === 0)) {
        this.quietest = 0;
        return null;
      }
      this.sinceStart = 0;
      this.cleanMoments = 0;
      for (const note of [...this.notes, ...this.strays]) note.heard = 0;
    }
    this.sinceStart++;
    if (this.sinceStart <= MOMENTS_OF_ATTACK) return null;
    const ringing = this.notes.filter((n) => strongestOf(heard, n.midis) > DOUBTFUL_STRENGTH);
    for (const note of ringing) note.heard++;
    for (const stray of this.strays) if (heard.strength(stray.midi) > DOUBTFUL_STRENGTH) stray.heard++;
    this.cleanMoments = ringing.length === this.notes.length ? this.cleanMoments + 1 : 0;
    const clean = this.cleanMoments >= CLEAN_MOMENTS_NEEDED;
    if (!clean && this.sinceStart < MOMENTS_TO_SETTLE) return null;
    const listened = this.sinceStart - MOMENTS_OF_ATTACK;
    this.sinceStart = null;
    this.quietest = level;
    const leastHeard = Math.min(...this.notes.map((n) => n.heard));
    return { stray: this.strays.filter((s) => s.heard > listened / 2).map((s) => s.string), missing: clean ? [] : this.notes.filter((n) => n.heard === leastHeard).flatMap((n) => n.strings) };
  }
}

function strongestOf(heard: Hearing, midis: number[]): number {
  return Math.max(...midis.map((m) => heard.strength(m)));
}

function strengthOfPitchClass(heard: Hearing, pc: number): number {
  let strongest = 0;
  for (let midi = LOWEST_MIDI; midi <= HIGHEST_CHORD_MIDI; midi++) {
    if (midi % 12 === pc) strongest = Math.max(strongest, heard.strength(midi));
  }
  return strongest;
}

/** Whether all of `chord` is definitely heard, and more strongly than the notes only `other` has (which may still be ringing). */
function isPlaying(strengths: number[], chord: ReadonlySet<number>, other: ReadonlySet<number>): boolean {
  const all = [...chord];
  if (all.some((pc) => strengths[pc] <= DOUBTFUL_STRENGTH)) return false;
  const own = all.filter((pc) => !other.has(pc));
  const others = [...other].filter((pc) => !chord.has(pc));
  const weakestOwn = Math.min(...(own.length ? own : all).map((pc) => strengths[pc]));
  return others.every((pc) => strengths[pc] < weakestOwn);
}
