import { handProblem, pickedFrets } from '@/music/hand';
import { topoOrder } from '@/tree/state';
import { fullTabTex } from './full-tab';
import type { TestPart } from './level-test';
import type { Content, SkillMeta, SongMeta } from './types';
import { extractTex } from './validate';

/**
 * Checks that lessons only use what's been taught: in the lesson itself, or in
 * one it requires, directly or through others.
 */
export function sequenceErrors(c: Content): string[] {
  const written = [...c.skills.values()].filter((s) => !s.outline);
  return written.flatMap((skill) => {
    const known = topoOrder(c, [skill.id]).flatMap((id) => c.skills.get(id) ?? []);
    return [
      ...chordErrors(skill, known),
      ...techniqueErrors(skill.body, known),
      ...wordErrors(skill.body, known),
      ...labelErrors(skill.body),
      ...handErrors(skill.body),
    ].map((e) => `${skill.id}: ${e}`);
  });
}

/**
 * Checks each way of playing a song against only the skills it lists, so a song is never
 * offered before everything in it has been taught. A song's "Playing it" sections follow
 * the order of its arrangements.
 */
export function songErrors(c: Content): string[] {
  const written = [...c.songs.values()].filter((s) => !s.outline);
  return written.flatMap((song) => {
    const sections = playingSections(song);
    if (sections.length !== song.arrangements.length)
      return [`${song.id}: Has ${sections.length} "## Playing it" sections for ${song.arrangements.length} arrangements`];
    return song.arrangements.flatMap((a, i) => {
      const known = topoOrder(c, a.requires).flatMap((id) => c.skills.get(id) ?? []);
      const source = a.fullTab ? `${sections[i]}\n\n${tabSource(a.title, a.fullTab.hand, fullTabTex(a.fullTab))}` : sections[i];
      return [...techniqueErrors(source, known), ...labelErrors(source), ...handErrors(source)].map((e) => `${song.id}/${a.id}: ${e}`);
    });
  });
}

/** Checks that a level's test only asks for what that level and those before it teach. */
export function levelTestErrors(c: Content, tests: TestPart[][]): string[] {
  return tests.flatMap((parts, level) => {
    const known = [...c.skills.values()].filter((s) => s.level <= level);
    return parts.flatMap((part) => {
      const source = testSource(part);
      return [...techniqueErrors(source, known), ...wordErrors(source, known), ...labelErrors(source), ...handErrors(source)].map((e) => `Level ${level} test, "${part.title}": ${e}`);
    });
  });
}

/** What a part of a test shows, as a lesson would write it. */
function testSource(part: TestPart): string {
  const shown = [part.title, part.proves];
  if (part.kind === 'questions') shown.push(...part.questions.flatMap((q) => [q.ask, ...q.answers]));
  if (part.kind === 'tab') shown.push(tabSource(part.title, part.hand, part.tex));
  return shown.join('\n\n');
}

function tabSource(title: string, hand: string | undefined, tex: string): string {
  // A section's name is in double quotes, which would end the attribute.
  return `<TabPlayer title="${title}"${hand ? ` hand="${hand}"` : ''} tex="${tex.replace(/\\section "[^"]*"/g, '')}" />`;
}

function playingSections(song: SongMeta): string[] {
  return song.body.split(/^(?=## )/m).filter((s) => s.startsWith('## Playing it'));
}

interface Shape {
  name: string;
  frets: string;
  fingers?: string;
}

function shapesIn(body: string): Shape[] {
  return [...body.matchAll(/<(?:ChordDiagram|CleanStrums|PlayAlong)\b([^>]*)>/g)].map(([, props]) => {
    const read = (prop: string) => new RegExp(`\\b${prop}="([^"]*)"`).exec(props)?.[1];
    return { name: read('name') ?? '', frets: read('frets') ?? '', fingers: read('fingers') };
  });
}

/** A shape with no open strings is the same one wherever it's played on the neck. */
function movable(frets: string): string {
  const parts = frets.includes('-') ? frets.split('-') : frets.split('');
  const pressed = parts.filter((p) => p !== 'x').map(Number);
  const lowest = Math.min(...pressed);
  return lowest === 0 ? parts.join('-') : parts.map((p) => (p === 'x' ? p : Number(p) - lowest + 1)).join('-');
}

/** "G (3-2-4)" and "G" are both G. */
function plainName(name: string): string {
  return name.replace(/\s*\(.*$/, '');
}

/** Whether one of these lessons teaches a chord shape. */
function isTaught({ name, frets, fingers }: Shape, known: SkillMeta[]): boolean {
  // Played wrong on purpose, to hear why it matters.
  if (name.startsWith('Muddy ') || frets === '000000') return true;
  return known
    .flatMap((s) => s.newChords.map((entry) => entry.split('/')))
    .some(([f, g]) => movable(f) === movable(frets) && (fingers === undefined || g === undefined || g === fingers));
}

/** The chords each way of playing a song shows on its page that no lesson it requires teaches, by arrangement id. */
export function newSongChords(c: Content, song: SongMeta): Record<string, string[]> {
  const sections = playingSections(song);
  return Object.fromEntries(
    song.arrangements.map((a, i) => {
      const known = topoOrder(c, a.requires).flatMap((id) => c.skills.get(id) ?? []);
      const names = shapesIn(sections.at(i) ?? '').filter((s) => !isTaught(s, known)).map((s) => plainName(s.name));
      return [a.id, [...new Set(names)]];
    }),
  );
}

function chordErrors(skill: SkillMeta, known: SkillMeta[]): string[] {
  const errors = shapesIn(skill.body)
    .filter((s) => !isTaught(s, known))
    .map((s) => `Uses the chord shape ${s.name} "${s.frets}/${s.fingers ?? ''}", which no lesson it requires teaches. If this one does, add it to newChords`);

  const names = new Set(known.flatMap((s) => shapesIn(s.body)).map((s) => plainName(s.name)));
  for (const [, from, to] of skill.body.matchAll(/<ChangeTimer from="([^"]*)" to="([^"]*)"/g))
    for (const name of [from, to]) if (!names.has(plainName(name))) errors.push(`Times changes to ${name}, which no lesson it requires teaches`);
  return [...new Set(errors)];
}

/** Things a lesson can use that have a lesson of their own, and how to spot them. */
const TECHNIQUES: { name: string; taughtIn: string[]; inTab?: (tex: string) => boolean; inBody?: RegExp }[] = [
  { name: 'tab', taughtIn: ['reading-tab'], inBody: /<TabPlayer\b|```/ },
  { name: 'a chord chart', taughtIn: ['open-chord-em'], inBody: /<(?:ChordDiagram|CleanStrums)\b/ },
  { name: 'notes drawn on the neck', taughtIn: ['the-musical-alphabet'], inBody: /<Fretboard\b/ },
  { name: 'notes above fret 4', taughtIn: ['higher-positions', 'same-note-different-string'], inTab: (t) => pickedFrets(t).some((f) => f > 4) },
  { name: 'a hand that moves along the neck', taughtIn: ['shifting'], inTab: (t) => reach(pickedFrets(t)) > 4 },
  { name: 'a tune in single notes that no chord holds', taughtIn: ['one-finger-per-fret'], inBody: /\bhand="(?:chord, then )?frets? / },
  { name: 'a strum', taughtIn: ['first-strum'], inTab: has(/\{[^}]*\bbd\b/) },
  { name: 'a strum on two strings', taughtIn: ['two-string-strums', 'power-chords'], inTab: has(/\((?:\d+\.\d\s+){1}\d+\.\d\)\.\d+\{[^}]*\bb[du]\b/) },
  { name: 'an upstroke strum', taughtIn: ['strumming-eighth-notes'], inTab: has(/\{[^}]*\bbu\b/) },
  { name: 'eighth notes', taughtIn: ['strumming-eighth-notes'], inTab: has(/\.8\b|:8\b/) },
  { name: 'sixteenth notes', taughtIn: ['sixteenth-note-picking', 'sixteenth-note-strumming', 'reading-standard-notation'], inTab: has(/\.16\b|:16\b/) },
  { name: 'triplets', taughtIn: ['swing', 'six-eight-time'], inTab: has(/\btu 3\b/) },
  { name: 'dotted or tied notes', taughtIn: ['long-and-short-notes'], inTab: has(/\{(?:[^}]*\s)?d\b|-\.\d/) },
  { name: 'swung notes', taughtIn: ['swing'], inTab: has(/triplet8th/) },
  { name: 'three beats in a bar', taughtIn: ['three-beats-in-a-bar'], inTab: has(/\\ts 3 4/) },
  { name: '6/8', taughtIn: ['six-eight-time'], inTab: has(/\\ts (?:6|12) 8/) },
  { name: 'a hammer-on or pull-off', taughtIn: ['hammer-ons'], inTab: has(/\{(?:[^}]*\s)?h\b/) },
  { name: 'a slide', taughtIn: ['slides'], inTab: has(/\{(?:[^}]*\s)?(?:sl|ss|sib|sia|sou|sod)\b/) },
  { name: 'a bend', taughtIn: ['string-bending'], inTab: has(/\{(?:[^}]*\s)?b \(/) },
  { name: 'vibrato', taughtIn: ['vibrato'], inTab: has(/\{(?:[^}]*\s)?v\b/) },
  { name: 'palm muting', taughtIn: ['palm-muting'], inTab: has(/\{(?:[^}]*\s)?pm\b/) },
  { name: 'a muted strum', taughtIn: ['muting-unused-strings', 'percussive-muting'], inTab: has(/\bx\.\d/) },
  { name: 'loudness marks', taughtIn: ['accents'], inTab: has(/\bdy\b/) },
  { name: 'strum arrows', taughtIn: ['reading-strum-arrows'], inBody: /<StrumPattern\b/ },
  { name: 'one-minute changes', taughtIn: ['changing-chords'], inBody: /<ChangeTimer\b/ },
  { name: 'Roman numerals', taughtIn: ['chords-in-a-key'], inBody: /(?<![\w♭/-])(?:♭?(?:III|II|IV|VII|VI)|iii|ii|iv|vi)(?![\w-])/ },
];

function has(pattern: RegExp): (tex: string) => boolean {
  return (tex) => pattern.test(tex.replace(/'[^']*'/g, ''));
}

/** How many frets apart the furthest pressed notes are, counting both: one finger per fret covers four. */
function reach(frets: number[]): number {
  const pressed = frets.filter((f) => f > 0);
  return pressed.length ? Math.max(...pressed) - Math.min(...pressed) + 1 : 0;
}

/** Words a beginner won't know, and the lesson that explains each. Using one earlier is fine with a link to that lesson. */
const WORDS: { word: RegExp; taughtIn: string[] }[] = [
  { word: /\b[A-G](?:♯|♭)|\b[A-G] (?:sharp|flat)\b|\blabels="names"/, taughtIn: ['the-musical-alphabet'] },
  { word: /\boctaves?\b/i, taughtIn: ['the-musical-alphabet'] },
  { word: /\b(?:semitones?|(?:half|whole) steps?)\b/i, taughtIn: ['semitones'] },
  { word: /\bintervals?\b|\broot(?: notes?)?\b|\b(?:3rd|5th) of (?:the|a) chord\b/i, taughtIn: ['why-major-and-minor-sound-different', 'ear-intervals'] },
  { word: /\bkey of\b|\bin the key\b/i, taughtIn: ['what-a-key-is'] },
  { word: /\bscales?\b/i, taughtIn: ['the-major-scale', 'minor-pentatonic-box-1'] },
  { word: /\bpentatonic\b/i, taughtIn: ['minor-pentatonic-box-1'] },
  { word: /\barpeggios?\b/i, taughtIn: ['arpeggio-picking'] },
  { word: /\bupstrokes?\b|\beighth notes?\b/i, taughtIn: ['strumming-eighth-notes'] },
  { word: /\b(?:quarter|half|whole) notes?\b/i, taughtIn: ['long-and-short-notes'] },
  { word: /\bsixteenth(?: notes?|s)\b/i, taughtIn: ['sixteenth-note-picking', 'sixteenth-note-strumming'] },
  { word: /\bpalm[- ]mut\w+|\bPM\b/i, taughtIn: ['palm-muting'] },
  { word: /\bhammer(?:-ons?| ons?)\b/i, taughtIn: ['hammer-ons'] },
  { word: /\bpull(?:-offs?| offs?)\b/i, taughtIn: ['hammer-ons-and-pull-offs'] },
  { word: /\bvibrato\b/i, taughtIn: ['vibrato'] },
  { word: /\bbarres?\b/i, taughtIn: ['barring-basics'] },
  { word: /\bpower chords?\b/i, taughtIn: ['power-chords'] },
  { word: /\bcapos?\b/i, taughtIn: ['capo-basics'] },
  { word: /\bdouble[- ]stops?\b/i, taughtIn: ['double-stops-in-thirds'] },
  { word: /\btriads?\b/i, taughtIn: ['triads-up-the-neck'] },
  { word: /\bCAGED\b/, taughtIn: ['caged-system'] },
  { word: /\blegato\b/i, taughtIn: ['legato'] },
  { word: /\bfills?\b(?= (?:between|over|around))|\ba fill\b/i, taughtIn: ['riffs-and-chords'] },
  { word: /\bshuffle\b/i, taughtIn: ['swing-and-shuffle'] },
  { word: /\bswung\b|\bswing eighths\b/i, taughtIn: ['swing'] },
];

/** Prose and labels, without the parts of tags that nobody reads. */
function readable(body: string): string {
  return body.replace(/\b(?:tex|scoreKey|url|kind|id)="[^"]*"/g, ' ').replace(/\b(?:barre|speed|tempo)=\{[^}]*\}/g, ' ').replace(/\]\([^)]*\)/g, ' ');
}

function techniqueErrors(source: string, known: SkillMeta[]): string[] {
  const ids = new Set(known.map((s) => s.id));
  const tabs = extractTex(source);
  const body = readable(source);
  return TECHNIQUES.filter(({ taughtIn, inTab, inBody }) => {
    const used = (inTab && tabs.some(inTab)) || inBody?.test(body);
    return used && !taughtIn.some((id) => ids.has(id));
  }).map(({ name, taughtIn }) => `Uses ${name}, but doesn't require "${taughtIn[0]}"`);
}

function wordErrors(source: string, known: SkillMeta[]): string[] {
  const ids = new Set(known.map((s) => s.id));
  const body = readable(source);
  return WORDS.flatMap(({ word, taughtIn }) => {
    const found = word.exec(body)?.[0];
    const explained = taughtIn.some((id) => ids.has(id) || source.includes(`(/skills/${id})`));
    return found && !explained ? [`Says "${found}" before "${taughtIn[0]}" explains it: use plain words, or say what it means and link there`] : [];
  });
}

/** Tabs that don't say whether to hold a chord or give each finger a fret. */
function handErrors(source: string): string[] {
  return [...source.matchAll(/<TabPlayer\b[\s\S]*?\/>/g)].flatMap(([tag]) => {
    const tex = extractTex(tag).at(0);
    // Its tab is hidden, because it's the answer.
    if (tex === undefined || /\slistenOnly\b/.test(tag)) return [];
    const problem = handProblem(tex, /\bhand="([^"]*)"/.exec(tag)?.[1]);
    return problem ? [`The tab "${/\btitle="([^"]*)"/.exec(tag)?.[1] ?? 'with no title'}" ${problem}`] : [];
  });
}

/** The name of the chord is what most people read, so every bar with a strummed chord starts with one. */
function labelErrors(source: string): string[] {
  return extractTex(source).flatMap((tex) =>
    tex.split('|').flatMap((bar, i) => {
      const strums = [...bar.matchAll(/\(([^()]*)\)\.\d+(\{[^}]*\bb[du]\b[^}]*\})/g)];
      const chord = strums.find(([, notes]) => notes.trim().split(/\s+/).length >= 4 && /(?:^|\s)[1-9]\d*\.\d/.test(notes));
      return chord && !/\b(?:ch|txt) '/.test(bar) ? [`Bar ${i + 1} of a tab has no chord name (write {bd ch 'Em'} on its first strum): ${bar.trim().slice(-60)}`] : [];
    }),
  );
}
