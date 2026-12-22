import { describe, expect, test } from 'vitest';
import { entryFor } from '@/chords/book';
import { loadContent } from '@/content/load';
import { barsToAlphaTex, parseChordSpec } from '@/music/chords';
import { checkTex } from '@/music/tex';
import { isStyle, numeralsText, PROGRESSIONS, progressionBySlug, progressionsForLesson, progressionsForSong, STYLE_IDS } from '@/progressions/book';
import { PROGRESSION_GUIDE } from '@/progressions/guide';
import { chartInKey, keyNamed, KEYS, numeralToChord, type Mode } from '@/progressions/numerals';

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

describe('every progression', () => {
  const { skills, songs } = loadContent();

  test('has its own slug', () => {
    expect(new Set(PROGRESSIONS.map((s) => s.slug)).size).toBe(PROGRESSIONS.length);
  });

  for (const s of PROGRESSIONS) {
    test(`${s.slug} is playable in every key`, () => {
      expect(KEYS[s.mode].map((k) => k.name)).toContain(s.key);
      for (const key of KEYS[s.mode]) {
        const bars = chartInKey(s.chart, key, s.mode).map((bar) => bar.map((c) => parseChordSpec(entryFor(c.chord.root.pc, c.chord.quality.id).voicings[0].frets)));
        expect(checkTex(barsToAlphaTex(bars, s.strum, s.tempo, s.swing)), key.name).toBeNull();
      }
    });

    test(`${s.slug} links to things that exist`, () => {
      const related = [...s.pairsWith, ...s.similar].map((l) => l.slug);
      expect(related.filter((slug) => !progressionBySlug(slug) || slug === s.slug)).toEqual([]);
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
    const missing = PROGRESSIONS.flatMap((s) => s.songs).filter((s) => !s.id && byTitle.has(`${s.title} ${s.artist}`.replace(/’/g, "'")));
    expect(missing).toEqual([]);
  });

  test('every style has several progressions', () => {
    for (const style of STYLE_IDS) expect(PROGRESSIONS.filter((s) => s.styles.includes(style)).length, style).toBeGreaterThan(3);
  });

  test('the guide links to lessons that exist', () => {
    expect(PROGRESSION_GUIDE.flatMap((t) => t.lessons).filter((id) => !skills.has(id))).toEqual([]);
  });
});

test('chords sharing a bar change halfway through it', () => {
  const c = parseChordSpec('x32010');
  const em = parseChordSpec('022000');
  const beats = barsToAlphaTex([[c, em]], 'DDDDDDDD', 90).split(' . ')[1].split(/(?<=\{bd\}) /);
  expect(beats.slice(0, 4).every((b) => b === beats[0])).toBe(true);
  expect(beats[4]).toContain('0.6');
});

test('lessons and songs can list the progressions that mention them', () => {
  expect(progressionsForLesson('ear-minor-iv').map((s) => s.slug)).toEqual(['farewell-iv', 'creep-changes']);
  // Sultans of Swing uses one progression in its verse and another in its solo.
  expect(progressionsForSong('sultans-of-swing').map((u) => `${u.progression.slug}: ${u.song.note}`)).toEqual([
    'watchtower: the instrumental tag and outro solo',
    'andalusian: first half of the verse',
  ]);
  expect(progressionsForSong('eruption')).toEqual([]);
});

test('writes a chart as one line of numerals', () => {
  expect(numeralsText(progressionBySlug('soul-steps')!)).toBe('I – ii – iii – IV – V – V');
});

test('only known styles count as styles', () => {
  expect(isStyle('blues')).toBe(true);
  expect(isStyle('polka')).toBe(false);
});
