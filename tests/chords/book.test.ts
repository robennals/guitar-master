import { describe, expect, test } from 'vitest';
import { capoOptions, chordBook, lookUpChord, substitutesFor } from '@/chords/book';
import { chordNotes, parseChordName, pitchClasses } from '@/chords/theory';
import { OPEN_STRING_PC } from '@/chords/voicings';
import { parseChordSpec } from '@/music/chords';
import { loadContent } from '@/content/load';
import { stringNotes } from '@/widgets/ChordDiagram';
import { neckNote } from '@/widgets/NeckMap';

const entries = [...chordBook().values()];

function sounding(frets: string): number[] {
  return parseChordSpec(frets).strings.flatMap((f, i) => (f === 'x' ? [] : [(OPEN_STRING_PC[i] + f) % 12]));
}

describe('every voicing', () => {
  test('every chord has at least one way to play it', () => {
    expect(entries.filter((e) => e.voicings.length === 0).map((e) => e.chord.symbol)).toEqual([]);
  });

  for (const entry of entries) {
    for (const v of entry.voicings) {
      test(`${entry.chord.symbol} ${v.frets} sounds the chord's notes and nothing else`, () => {
        const notes = new Set(sounding(v.frets));
        const wanted = pitchClasses(entry.chord);
        expect([...notes].filter((n) => !wanted.has(n)), 'notes outside the chord').toEqual([]);
        // The perfect 5th may be left out (except from a power chord, which is nothing but root and 5th).
        const required = entry.chord.quality.intervals
          .filter((iv) => entry.chord.quality.id === '5' || iv.semitones !== 7)
          .map((iv) => (entry.chord.root.pc + iv.semitones) % 12);
        expect(required.filter((n) => !notes.has(n)), 'chord notes missing').toEqual([]);
      });

      test(`${entry.chord.symbol} ${v.frets} fits a chord box and has a finger on every fretted string`, () => {
        const spec = parseChordSpec(v.frets, v.fingers);
        const fretted = spec.strings.filter((f): f is number => typeof f === 'number' && f > 0);
        expect(Math.max(...fretted) - spec.baseFret).toBeLessThan(4);
        spec.strings.forEach((f, i) => {
          expect(spec.fingers[i] !== null, `string ${i} at fret ${f}`).toBe(typeof f === 'number' && f > 0);
        });
      });
    }
  }

  test('an open chord links to a lesson that teaches that shape', () => {
    const { skills } = loadContent();
    const wrong = entries.flatMap((e) => e.voicings).filter((v) => v.lesson && /^[x\d]*0[x\d]*$/.test(v.frets) && !skills.get(v.lesson)?.newChords.includes(`${v.frets}/${v.fingers}`));
    expect(wrong.map((v) => `${v.frets}/${v.fingers} in ${v.lesson}`)).toEqual([]);
  });

  test('lessons linked from voicings exist', () => {
    const skills = loadContent().skills;
    const lessons = new Set(entries.flatMap((e) => e.voicings.flatMap((v) => (v.lesson ? [v.lesson] : []))));
    expect([...lessons].filter((id) => !skills.has(id))).toEqual([]);
  });
});

describe('the book', () => {
  test('open chords come first, then harder shapes', () => {
    expect(lookUpChord('C')!.voicings[0].frets).toBe('x32010');
    expect(lookUpChord('F')!.voicings[0].frets).toBe('xx3211');
    expect(lookUpChord('F')!.voicings.map((v) => v.frets)).toContain('133211');
  });

  test('rates difficulty', () => {
    expect(lookUpChord('Em')!.voicings[0].difficulty).toBe('Easy');
    expect(lookUpChord('F')!.voicings.find((v) => v.frets === '133211')!.difficulty).toBe('Hard');
  });

  test('spells notes by letter, the way charts do', () => {
    expect(chordNotes(lookUpChord('Cm')!.chord).map((n) => n.name)).toEqual(['C', 'E♭', 'G']);
    expect(chordNotes(lookUpChord('F7')!.chord).map((n) => n.name)).toEqual(['F', 'A', 'C', 'E♭']);
    expect(chordNotes(lookUpChord('C#')!.chord).map((n) => n.name)).toEqual(['C♯', 'F', 'G♯']);
    expect(chordNotes(lookUpChord('Cdim7')!.chord).map((n) => n.name)).toEqual(['C', 'E♭', 'G♭', 'A']);
  });
});

describe('parseChordName', () => {
  test.each([
    ['C', 'C'], ['Am', 'Am'], ['F#m7', 'F♯m7'], ['Gbmaj7', 'F♯maj7'], ['bb', 'B♭'], ['Bm', 'Bm'],
    ['c minor', 'Cm'], ['D♭ sus4', 'C♯sus4'], ['E flat 7', 'E♭7'], ['CM7', 'Cmaj7'], ['Cm7', 'Cm7'],
    ['Bø', 'Bm7♭5'], ['G°7', 'Gdim7'], ['A+', 'Aaug'], ['Esus', 'Esus4'],
  ])('%s → %s', (text, symbol) => {
    const parsed = parseChordName(text);
    expect(parsed && parsed.root.name + parsed.quality.symbol).toBe(symbol);
  });

  test('returns null for things that are not chords', () => {
    expect(parseChordName('hello')).toBeNull();
    expect(parseChordName('Cmaj13')).toBeNull();
  });
});

describe('substitutes', () => {
  const subs = (name: string) => substitutesFor(lookUpChord(name)!).map((s) => `${s.kind}:${s.entry.chord.symbol}`);

  test('a major chord can swap for its relative minor, or dress up', () => {
    expect(subs('C')).toEqual(expect.arrayContaining(['swap:Am', 'swap:Em', 'richer:Cmaj7', 'simpler:C5']));
  });

  test('extended chords simplify to their triad', () => {
    expect(subs('Cmaj7')).toContain('simpler:C');
    expect(subs('Am7')).toContain('simpler:Am');
    expect(subs('G9')).toEqual(expect.arrayContaining(['simpler:G7', 'simpler:G']));
  });

  test('a 7 chord has the tritone and diminished substitutes', () => {
    expect(subs('G7')).toEqual(expect.arrayContaining(['swap:C♯7', 'swap:Bdim']));
  });

  test('finds chords with exactly the same notes', () => {
    expect(subs('Am7')).toContain('same-notes:C6');
    expect(subs('Cdim7')).toEqual(expect.arrayContaining(['same-notes:E♭dim7', 'same-notes:F♯dim7', 'same-notes:Adim7']));
  });

  test('lists the notes they share', () => {
    const am = substitutesFor(lookUpChord('C')!).find((s) => s.entry.chord.symbol === 'Am')!;
    expect(am.shared).toEqual(['C', 'E']);
  });
});

describe('capoOptions', () => {
  test('F is an E shape with a capo on the 1st fret', () => {
    const options = capoOptions(lookUpChord('F')!);
    expect(options[0]).toMatchObject({ capo: 1, frets: '133211' });
    expect(options[0].shape.chord.symbol).toBe('E');
  });

  test('chords that already have an easy shape need no capo', () => {
    expect(capoOptions(lookUpChord('G')!)).toEqual([]);
  });

  test('F♯m is Em with a capo on the 2nd fret', () => {
    expect(capoOptions(lookUpChord('F#m')!).map((o) => `${o.capo}:${o.shape.chord.symbol}`)).toContain('2:Em');
  });
});

test('a chart names the note on each string the way the chord spells it', () => {
  expect(stringNotes('G (four fingers)', parseChordSpec('320033'))).toEqual(['G', 'B', 'D', 'G', 'D', 'G']);
  expect(stringNotes('Cm', parseChordSpec('x35543'))).toEqual([null, 'C', 'G', 'C', 'E♭', 'G']);
  expect(stringNotes('Cm9', parseChordSpec('x31333'))).toEqual([null, 'C', 'E♭', 'B♭', 'D', 'G']);
  expect(stringNotes('Cm, root on G', parseChordSpec('xxx543')).slice(3)).toEqual(['C', 'E♭', 'G']);
  expect(stringNotes('D/F#', parseChordSpec('2x0232'))).toEqual(['F♯', null, 'D', 'A', 'D', 'F♯']);
});

test('the neck map names every note, and picks out a chord’s', () => {
  // Low E string: E, then F, then the note with two names.
  expect([0, 1, 2, 12].map((fret) => neckNote(0, fret).names)).toEqual([['E'], ['F'], ['F♯', 'G♭'], ['E']]);
  expect(neckNote(0, 2).style).toBe('between');
  // C minor: C is the root, D♯/E♭ is spelled E♭, and D isn't in it.
  expect(neckNote(1, 3, 'Cm')).toEqual({ names: ['C'], style: 'root' });
  expect(neckNote(2, 1, 'Cm')).toEqual({ names: ['E♭'], style: 'in-chord' });
  expect(neckNote(2, 0, 'Cm').style).toBe('outside');
});
