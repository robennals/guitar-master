import { parseChordSpec } from '@/music/chords';
import { chord, chordNotes, parseChordName, pitchClasses, QUALITIES, QUALITY_IDS, ROOTS, rootByPc, type Chord, type QualityId } from './theory';
import { difficultyOf, difficultyScore, fretsToSpec, OPEN_VOICINGS, openVoicing, placeTemplate, TEMPLATES, type Difficulty, type Voicing } from './voicings';

export interface RatedVoicing extends Voicing {
  score: number;
  difficulty: Difficulty;
}

export interface BookEntry {
  chord: Chord;
  /** The hand-picked open and easy shapes first, then the movable ones; easiest first within each. */
  voicings: RatedVoicing[];
}

function rate(v: Voicing): RatedVoicing {
  const score = difficultyScore(v.frets, v.fingers);
  return { ...v, score, difficulty: difficultyOf(score) };
}

function lowestFret(v: Voicing): number {
  return Math.min(...parseChordSpec(v.frets).strings.filter((f): f is number => f !== 'x'));
}

function buildBook(): Map<string, BookEntry> {
  const book = new Map<string, BookEntry>();
  for (const r of ROOTS) for (const id of QUALITY_IDS) {
    const c = chord(r, QUALITIES[id]);
    book.set(c.slug, { chord: c, voicings: [] });
  }
  const handPicked = new Set<RatedVoicing>();
  const add = (slug: string, v: Voicing) => {
    const entry = book.get(slug)!;
    if (!entry.voicings.some((w) => w.frets === v.frets)) entry.voicings.push(rate(v));
  };
  for (const v of OPEN_VOICINGS) {
    const parsed = parseChordName(v.chord);
    if (!parsed) throw new Error(`Open voicing names an unknown chord "${v.chord}"`);
    add(chord(parsed.root, parsed.quality).slug, openVoicing(v));
  }
  for (const entry of book.values()) for (const v of entry.voicings) handPicked.add(v);
  for (const t of TEMPLATES) for (const r of ROOTS) {
    const v = placeTemplate(t, r.pc);
    if (v) add(chord(r, QUALITIES[t.quality]).slug, v);
  }
  for (const entry of book.values()) {
    // A chart's familiar shape beats a movable one even when the movable one scores a little easier:
    // a three-finger cluster at the 10th fret is no beginner's F.
    const group = (v: RatedVoicing) => (handPicked.has(v) ? 0 : 1);
    entry.voicings.sort((a, b) => group(a) - group(b) || a.score - b.score || lowestFret(a) - lowestFret(b));
  }
  return book;
}

let cached: Map<string, BookEntry> | null = null;

/** Every chord in the book, by slug. */
export function chordBook(): Map<string, BookEntry> {
  cached ??= buildBook();
  return cached;
}

export function entryFor(rootPc: number, quality: QualityId): BookEntry {
  return chordBook().get(chord(rootByPc(rootPc), QUALITIES[quality]).slug)!;
}

/** The chord a name like "F#m7" refers to, if it's in the book. */
export function lookUpChord(text: string): BookEntry | null {
  const parsed = parseChordName(text);
  return parsed ? entryFor(parsed.root.pc, parsed.quality.id) : null;
}

export type SubstituteKind = 'simpler' | 'richer' | 'swap' | 'same-notes';

export interface Substitute {
  entry: BookEntry;
  kind: SubstituteKind;
  why: string;
  /** Notes the two chords have in common, spelled as in the original chord. */
  shared: string[];
}

interface Rule {
  from: QualityId[];
  /** Semitones from the original root to the substitute's root. */
  shift: number;
  to: QualityId;
  kind: Exclude<SubstituteKind, 'same-notes'>;
  why: string;
}

const COLOURFUL: QualityId[] = ['major', 'minor', '7', 'm7', 'maj7', 'sus2', 'sus4', '7sus4', 'add9', '6', 'm6', '9'];

const RULES: Rule[] = [
  // Simpler: drop the extra notes.
  { from: ['7', 'maj7', '6', 'add9'], shift: 0, to: 'major', kind: 'simpler', why: 'The plain major chord: drop the extra note and keep the root, 3rd and 5th.' },
  { from: ['9'], shift: 0, to: '7', kind: 'simpler', why: 'Drop the 9th; the 7 chord does the same job.' },
  { from: ['9'], shift: 0, to: 'major', kind: 'simpler', why: 'The plain major chord underneath it.' },
  { from: ['m7', 'm6'], shift: 0, to: 'minor', kind: 'simpler', why: 'The plain minor chord: drop the extra note.' },
  { from: ['sus2', 'sus4'], shift: 0, to: 'major', kind: 'simpler', why: 'Sus chords usually stand in for the major chord — play that and you lose only the colour.' },
  { from: ['7sus4'], shift: 0, to: '7', kind: 'simpler', why: 'Put the 3rd back: the plain 7 chord.' },
  { from: ['7sus4'], shift: 0, to: 'sus4', kind: 'simpler', why: 'Drop the 7th and keep the suspended sound.' },
  { from: ['dim7', 'm7b5'], shift: 0, to: 'dim', kind: 'simpler', why: 'The diminished triad: drop the 7th.' },
  { from: ['aug'], shift: 0, to: 'major', kind: 'simpler', why: 'The major chord it stretches from — often what comes next anyway.' },
  { from: COLOURFUL, shift: 0, to: '5', kind: 'simpler', why: 'Root and 5th only: fine in rock and with distortion, though it loses the major or minor colour.' },
  // Richer: add a note.
  { from: ['major'], shift: 0, to: 'maj7', kind: 'richer', why: 'Add the major 7th for a soft, dreamy sound.' },
  { from: ['major'], shift: 0, to: 'add9', kind: 'richer', why: 'Add the 9th for shimmer — popular in acoustic pop.' },
  { from: ['major'], shift: 0, to: 'sus2', kind: 'richer', why: 'Swap the 3rd for the 2nd: more open, less sweet.' },
  { from: ['major'], shift: 0, to: 'sus4', kind: 'richer', why: 'Swap the 3rd for the 4th, then back again, for movement inside one chord.' },
  { from: ['major'], shift: 0, to: '6', kind: 'richer', why: 'Add the 6th for a vintage, swing feel.' },
  { from: ['major'], shift: 0, to: '7', kind: 'richer', why: 'Add the ♭7 for a bluesy pull towards the next chord.' },
  { from: ['minor'], shift: 0, to: 'm7', kind: 'richer', why: 'Add the ♭7 for a smoother, mellower minor.' },
  { from: ['minor'], shift: 0, to: 'm6', kind: 'richer', why: 'Add the 6th for a darker, jazzier minor.' },
  { from: ['7'], shift: 0, to: '9', kind: 'richer', why: 'Add the 9th: the funk and soul version.' },
  { from: ['7'], shift: 0, to: '7sus4', kind: 'richer', why: 'Hold the 3rd up a step, then let it fall back.' },
  { from: ['5'], shift: 0, to: 'major', kind: 'richer', why: 'Add the major 3rd for a full major chord.' },
  { from: ['5'], shift: 0, to: 'minor', kind: 'richer', why: 'Add the minor 3rd for a full minor chord.' },
  { from: ['dim'], shift: 0, to: 'dim7', kind: 'richer', why: 'Add the diminished 7th: even more suspense.' },
  { from: ['dim'], shift: 0, to: 'm7b5', kind: 'richer', why: 'Add the ♭7 for the half-diminished sound.' },
  // Swap: a different chord that does a similar job.
  { from: ['major'], shift: 9, to: 'minor', kind: 'swap', why: 'Its relative minor: shares two notes, so it fits the same melody with a sadder feel.' },
  { from: ['major'], shift: 4, to: 'minor', kind: 'swap', why: 'Shares two notes: a common, gentler stand-in.' },
  { from: ['minor'], shift: 3, to: 'major', kind: 'swap', why: 'Its relative major: shares two notes, so it brightens the same spot.' },
  { from: ['minor'], shift: 8, to: 'major', kind: 'swap', why: 'Shares two notes: a warm alternative in the same place.' },
  { from: ['maj7'], shift: 4, to: 'm7', kind: 'swap', why: 'Shares three of its four notes — the same mood without the root.' },
  { from: ['maj7'], shift: 9, to: 'm7', kind: 'swap', why: 'Shares three of its four notes: its relative minor 7.' },
  { from: ['m7'], shift: 3, to: 'maj7', kind: 'swap', why: 'Shares three of its four notes: its relative major 7.' },
  { from: ['7', '9'], shift: 6, to: '7', kind: 'swap', why: 'The tritone substitute: shares the 3rd and 7th that make it pull, so it slides into the next chord a half-step away. A jazz favourite.' },
  { from: ['7'], shift: 4, to: 'dim', kind: 'swap', why: 'The diminished chord a major 3rd up is this 7 chord without its root — same pull, lighter sound.' },
  { from: ['7'], shift: 4, to: 'dim7', kind: 'swap', why: 'The 7 chord with a ♭9 in place of its root: same pull, much more drama.' },
  { from: ['dim', 'dim7'], shift: 8, to: '7', kind: 'swap', why: 'The 7 chord it implies: put back the root a major 3rd below.' },
];

/** Chords that can stand in for this one, grouped by kind, easiest first within each kind. */
export function substitutesFor(entry: BookEntry): Substitute[] {
  const c = entry.chord;
  const notes = chordNotes(c);
  const shared = (other: Chord) => {
    const theirs = pitchClasses(other);
    return notes.filter((n) => theirs.has(n.pc)).map((n) => n.name);
  };
  const subs: Substitute[] = [];
  const seen = new Set([c.slug]);
  const push = (other: BookEntry, kind: SubstituteKind, why: string) => {
    if (seen.has(other.chord.slug) || other.voicings.length === 0) return;
    seen.add(other.chord.slug);
    subs.push({ entry: other, kind, why, shared: shared(other.chord) });
  };

  const mine = [...pitchClasses(c)].sort().join(',');
  for (const other of chordBook().values()) {
    if ([...pitchClasses(other.chord)].sort().join(',') === mine) {
      push(other, 'same-notes', 'Exactly the same notes — which name a chart uses depends on the bass note and what the music is doing.');
    }
  }
  for (const rule of RULES) {
    if (rule.from.includes(c.quality.id)) push(entryFor(c.root.pc + rule.shift, rule.to), rule.kind, rule.why);
  }
  const order: SubstituteKind[] = ['same-notes', 'simpler', 'swap', 'richer'];
  return subs.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.entry.voicings[0].score - b.entry.voicings[0].score);
}

export interface CapoOption {
  capo: number;
  /** The open chord whose shape you play behind the capo. */
  shape: BookEntry;
  voicing: RatedVoicing;
  /** The voicing as it sounds with the capo on: every fret raised by `capo`. */
  frets: string;
}

const MAX_CAPO = 7;

/**
 * Easy open shapes that sound as this chord with a capo, lowest capo first.
 * Only offered when the chord has no easy shape of its own.
 */
export function capoOptions(entry: BookEntry): CapoOption[] {
  if (entry.voicings[0]?.difficulty === 'Easy') return [];
  const options: CapoOption[] = [];
  for (let capo = 1; capo <= MAX_CAPO; capo++) {
    const shape = entryFor(entry.chord.root.pc - capo, entry.chord.quality.id);
    const voicing = shape.voicings.find((v) => v.difficulty === 'Easy' && v.shape === 'Open chord');
    if (!voicing) continue;
    const frets = voicing.frets.split('').map((f) => (f === 'x' ? null : Number(f) + capo));
    options.push({ capo, shape, voicing, frets: fretsToSpec(frets) });
  }
  return options;
}
