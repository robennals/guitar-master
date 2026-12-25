import { describe, expect, test } from 'vitest';
import * as alphaTab from '@coderline/alphatab';
import { expectedNotes, Grader, judge, STRICTNESS, type ExpectedNote } from '@/music/listen';
import { OPEN_STRINGS_MIDI, parseChordSpec } from '@/music/chords';
import { hear, type Hearing } from '@/music/pitch';
import { RATE, render } from '../helpers/recorded-guitar';

function parse(tex: string) {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  return importer.readScore();
}

/** Audio holding one clear pitch. */
const single = (midi: number): Hearing => ({ pitch: { midi, clarity: 0.95 }, strength: () => 0 });
/** Audio holding a chord: each note's strength, 0 for anything else. */
const chord = (strengths: Record<number, number>): Hearing => ({ pitch: null, strength: (m) => strengths[m] ?? 0 });
const silence: Hearing = { pitch: null, strength: () => 0 };

describe('expectedNotes', () => {
  test('lists single notes and chords with their sounding pitch and timing', () => {
    // Open A string, then a C on the A string, then a two-note chord.
    const notes = expectedNotes(parse('0.5.4 3.5.4 (0.4 2.3).2 |'));
    expect(notes.map((n) => [n.midi, n.startTick, n.endTick, n.inChord])).toEqual([
      [45, 0, 960, false],
      [48, 960, 1920, false],
      [50, 1920, 3840, true],
      [57, 1920, 3840, true],
    ]);
  });

  test('says which notes a chord doubles in another octave', () => {
    // Open C: C3 E3 G3 C4 E4.
    const notes = expectedNotes(parse('(3.5 2.4 0.3 1.2 0.1).1 |'));
    expect(notes.map((n) => [n.midi, n.octaves]).sort()).toEqual([[48, [60]], [52, [64]], [55, []], [60, [48]], [64, [52]]]);
  });

  test('skips rests, dead notes and tied-on notes', () => {
    const notes = expectedNotes(parse('0.5.4 r.4 x.5.4 0.5.4 -.5.4 |'));
    expect(notes.map((n) => n.startTick)).toEqual([0, 2880]);
  });
});

const note = (midi: number, inChord = false, octaves: number[] = []): ExpectedNote => ({ id: 1, midi, startTick: 0, endTick: 960, inChord, octaves });

describe('judge', () => {
  test('a single note within half a semitone is exact', () => {
    expect(judge(note(57), single(57.3))).toBe('exact');
  });
  test('a semitone off, or an octave off, is near', () => {
    expect(judge(note(57), single(58))).toBe('near');
    expect(judge(note(57), single(45))).toBe('near');
  });
  test('a different note is no match', () => {
    expect(judge(note(57), single(60))).toBeNull();
    expect(judge(note(57), silence)).toBeNull();
  });
  test('a single note with other strings ringing (no clear pitch) is judged by its strength', () => {
    expect(judge(note(57), { pitch: { midi: 57, clarity: 0.5 }, strength: () => 0 })).toBeNull();
    expect(judge(note(57), { pitch: null, strength: (m) => (m === 57 ? 0.7 : 0) })).toBe('exact');
  });
  test('a clear wrong pitch outweighs the spectrum', () => {
    expect(judge(note(55), { pitch: { midi: 48, clarity: 0.95 }, strength: () => 0.5 })).toBeNull();
  });
  test('a chord note is judged by its strength', () => {
    expect(judge(note(60, true), chord({ 60: 0.8 }))).toBe('exact');
    expect(judge(note(60, true), chord({ 60: 0.2 }))).toBe('near');
    expect(judge(note(60, true), chord({ 60: 0.05 }))).toBeNull();
  });
  test('a chord note counts if the same note is heard in another octave of the chord', () => {
    expect(judge(note(48, true, [60]), chord({ 48: 0.2, 60: 0.6 }))).toBe('exact');
    expect(judge(note(48, true), chord({ 48: 0.2, 60: 0.6 }))).toBe('near');
  });
});

describe('judge at each strictness', () => {
  test('strict wants the pitch closer than normal does', () => {
    expect(judge(note(57), single(57.4), STRICTNESS.normal)).toBe('exact');
    expect(judge(note(57), single(57.4), STRICTNESS.strict)).toBe('near');
  });
  test('the wrong octave is right when relaxed, near at normal, and wrong when strict', () => {
    expect(judge(note(57), single(45), STRICTNESS.relaxed)).toBe('exact');
    expect(judge(note(57), single(45), STRICTNESS.normal)).toBe('near');
    expect(judge(note(57), single(45), STRICTNESS.strict)).toBeNull();
  });
  test('a faint chord note is enough when relaxed but not when strict', () => {
    const faint = chord({ 60: 0.3 });
    expect(judge(note(60, true), faint, STRICTNESS.relaxed)).toBe('exact');
    expect(judge(note(60, true), faint, STRICTNESS.strict)).toBe('near');
  });
});

describe('Grader', () => {
  const notes: ExpectedNote[] = [
    { id: 1, midi: 45, startTick: 0, endTick: 960, inChord: false, octaves: [] },
    { id: 2, midi: 48, startTick: 960, endTick: 1920, inChord: false, octaves: [] },
    { id: 3, midi: 50, startTick: 1920, endTick: 2880, inChord: false, octaves: [] },
  ];
  const slack = 100;

  test('turns a note green once it is clearly heard, without waiting for the cursor to pass', () => {
    const g = new Grader(notes);
    g.hear(100, slack, single(45));
    expect(g.grades.get(1)).toBeUndefined();
    expect(g.hear(150, slack, single(45))).toBe(true);
    expect(g.grades.get(1)).toBe('hit');
  });

  test('grades notes once the cursor has passed them: near → close, nothing → miss', () => {
    const g = new Grader(notes);
    g.hear(1000, slack, single(49));
    g.hear(1100, slack, single(49));
    g.hear(1500, slack, silence);
    expect(g.settle(2100, slack)).toBe(true);
    expect(g.grades.get(1)).toBe('miss');
    expect(g.grades.get(2)).toBe('close');
    expect(g.grades.has(3)).toBe(false);
  });

  test('a note played a little early still counts', () => {
    const g = new Grader(notes);
    g.hear(880, slack, single(48));
    g.hear(900, slack, single(48));
    expect(g.grades.get(2)).toBe('hit');
  });

  test('a single exact moment is only close', () => {
    const g = new Grader(notes);
    g.hear(1000, slack, single(48));
    g.settle(Infinity, slack);
    expect(g.grades.get(2)).toBe('close');
    expect(g.tally()).toEqual({ hit: 0, close: 1, miss: 2 });
  });

  test('reset starts a fresh run', () => {
    const g = new Grader(notes);
    g.settle(Infinity, slack);
    g.reset();
    expect(g.grades.size).toBe(0);
  });

  test('strict needs more moments of the right note before it turns green', () => {
    const g = new Grader(notes, STRICTNESS.strict);
    g.hear(100, slack, single(45));
    g.hear(150, slack, single(45));
    expect(g.grades.get(1)).toBeUndefined();
    g.hear(200, slack, single(45));
    expect(g.grades.get(1)).toBe('hit');
  });
});

/** What Listen makes of a strummed chord, from recordings of real guitars: which of `expected`'s notes turn green. */
function greenNotes(sound: string, played: string, expected: string): number[] {
  const beat = parseChordSpec(played).strings.flatMap((fret, i) => (fret === 'x' ? [] : [`${fret}.${6 - i}`]));
  const audio = render(sound, `\\tempo 60 . (${beat.join(' ')}).2 r.2`);
  const midis = parseChordSpec(expected).strings.flatMap((fret, i) => (fret === 'x' ? [] : [OPEN_STRINGS_MIDI[i] + fret]));
  const moments = Array.from({ length: 10 }, (_, i) => {
    const start = Math.floor((0.05 + i * 0.06) * RATE);
    return hear(audio.subarray(start, start + 8192), RATE);
  });
  return midis.filter((midi) => {
    const note: ExpectedNote = { id: 1, midi, startTick: 0, endTick: 960, inChord: true, octaves: midis.filter((m) => m !== midi && m % 12 === midi % 12) };
    return moments.filter((heard) => judge(note, heard) === 'exact').length >= 2;
  });
}

const CHORDS = { C: 'x32010', G: '320003', D: 'xx0232', Em: '022000', Am: 'x02210', E: '022100', Dm: 'xx0231' };

describe.each(['steel', 'nylon', 'clean'])('chords recorded on a %s guitar', (sound) => {
  test.each(Object.entries(CHORDS))('every string of %s turns green', (_, frets) => {
    expect(greenNotes(sound, frets, frets)).toHaveLength(frets.replaceAll('x', '').length);
  });

  test('a string that didn’t ring, with no other playing its note, does not', () => {
    // E without its G♯, and C without its G.
    expect(greenNotes(sound, '022x00', CHORDS.E)).not.toContain(56);
    expect(greenNotes(sound, 'x32x10', CHORDS.C)).not.toContain(55);
  });

  test('the wrong chord does not', () => {
    // Am instead of C: the G isn't there.
    expect(greenNotes(sound, CHORDS.Am, CHORDS.C)).not.toContain(55);
  });
});
