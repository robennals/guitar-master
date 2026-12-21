import { describe, expect, test } from 'vitest';
import { entryFor } from '@/chords/book';
import { loadContent } from '@/content/load';
import { barsToAlphaTex, parseChordSpec } from '@/music/chords';
import { checkTex } from '@/music/tex';
import { isStyle, numeralsText, SEQUENCES, sequenceBySlug, sequencesForLesson, sequencesForSong, STYLE_IDS } from '@/sequences/book';
import { SEQUENCE_GUIDE } from '@/sequences/guide';
import { chartInKey, keyNamed, KEYS, numeralToChord, type Mode } from '@/sequences/numerals';

const symbols = (chart: string, key: string, mode: Mode) => chartInKey(chart, keyNamed(key, mode), mode).flat().map((c) => c.symbol).join(' ');

describe('chords from numerals', () => {
  test.each<[string, string, Mode, string]>([
    ['I | V | vi | IV', 'G', 'major', 'G D Em C'],
    ['I | III | IV | iv', 'G', 'major', 'G B C Cm'],
    ['♭VI | ♭VII | I', 'E', 'major', 'C D E'],
    ['i | VII | VI | V', 'D', 'minor', 'Dm C B♭ A'],
    ['iiø7 | V7 | i7', 'A', 'minor', 'Bm7♭5 E7 Am7'],
    // Spelled for the key, whatever the chord book calls the same chord.
    ['I | IV | V', 'D♭', 'major', 'D♭ G♭ A♭'],
    ['i | iv | VI', 'F', 'minor', 'Fm B♭m D♭'],
    ['i | V7', 'C♯', 'minor', 'C♯m G♯7'],
  ])('%s in %s %s', (chart, key, mode, expected) => {
    expect(symbols(chart, key, mode)).toBe(expected);
  });

  test('rejects numerals it cannot read', () => {
    expect(() => numeralToChord('H', keyNamed('C', 'major'), 'major')).toThrow('"H"');
    expect(() => numeralToChord('V13', keyNamed('C', 'major'), 'major')).toThrow('"V13"');
  });
});

describe('every sequence', () => {
  const { skills, songs } = loadContent();

  test('has its own slug', () => {
    expect(new Set(SEQUENCES.map((s) => s.slug)).size).toBe(SEQUENCES.length);
  });

  for (const s of SEQUENCES) {
    test(`${s.slug} is playable in every key`, () => {
      expect(KEYS[s.mode].map((k) => k.name)).toContain(s.key);
      for (const key of KEYS[s.mode]) {
        const bars = chartInKey(s.chart, key, s.mode).map((bar) => bar.map((c) => parseChordSpec(entryFor(c.chord.root.pc, c.chord.quality.id).voicings[0].frets)));
        expect(checkTex(barsToAlphaTex(bars, s.strum, s.tempo, s.swing)), key.name).toBeNull();
      }
    });

    test(`${s.slug} links to things that exist`, () => {
      const related = [...s.pairsWith, ...s.similar].map((l) => l.slug);
      expect(related.filter((slug) => !sequenceBySlug(slug) || slug === s.slug)).toEqual([]);
      expect(s.lessons.filter((id) => !skills.has(id))).toEqual([]);
      for (const song of s.songs) {
        if (!song.id) continue;
        // Compared without punctuation: song files use straight apostrophes.
        const plain = (text = '') => text.toLowerCase().replace(/[^a-z0-9]/g, '');
        expect(plain(songs.get(song.id)?.title), song.id).toBe(plain(song.title));
      }
      expect(s.pairsWith.length).toBeGreaterThan(0);
      expect(s.similar.length).toBeGreaterThan(0);
      expect(s.songs.length).toBeGreaterThan(1);
    });
  }

  test('songs that have a page here link to it', () => {
    const byTitle = new Map([...songs.values()].map((s) => [`${s.title} ${s.artist}`.replace(/’/g, "'"), s.id]));
    const missing = SEQUENCES.flatMap((s) => s.songs).filter((s) => !s.id && byTitle.has(`${s.title} ${s.artist}`.replace(/’/g, "'")));
    expect(missing).toEqual([]);
  });

  test('every style has several sequences', () => {
    for (const style of STYLE_IDS) expect(SEQUENCES.filter((s) => s.styles.includes(style)).length, style).toBeGreaterThan(3);
  });

  test('the guide links to lessons that exist', () => {
    expect(SEQUENCE_GUIDE.flatMap((t) => t.lessons).filter((id) => !skills.has(id))).toEqual([]);
  });
});

test('chords sharing a bar change halfway through it', () => {
  const c = parseChordSpec('x32010');
  const em = parseChordSpec('022000');
  const beats = barsToAlphaTex([[c, em]], 'DDDDDDDD', 90).split(' . ')[1].split(/(?<=\{bd\}) /);
  expect(beats.slice(0, 4).every((b) => b === beats[0])).toBe(true);
  expect(beats[4]).toContain('0.6');
});

test('lessons and songs can list the sequences that mention them', () => {
  expect(sequencesForLesson('ear-minor-iv').map((s) => s.slug)).toEqual(['farewell-iv', 'creep-changes']);
  // Sultans of Swing uses one sequence in its verse and another in its solo.
  expect(sequencesForSong('sultans-of-swing').map((u) => `${u.sequence.slug}: ${u.song.note}`)).toEqual([
    'watchtower: the instrumental tag and outro solo',
    'andalusian: first half of the verse',
  ]);
  expect(sequencesForSong('eruption')).toEqual([]);
});

test('writes a chart as one line of numerals', () => {
  expect(numeralsText(sequenceBySlug('soul-steps')!)).toBe('I – ii – iii – IV – V – V');
});

test('only known styles count as styles', () => {
  expect(isStyle('blues')).toBe(true);
  expect(isStyle('polka')).toBe(false);
});
