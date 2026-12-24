import { topoOrder } from '@/tree/state';
import type { Content, SkillMeta } from './types';
import { extractTex } from './validate';

/**
 * Checks that lessons only use what's been taught: in the lesson itself, or in
 * one it requires, directly or through others.
 */
export function sequenceErrors(c: Content): string[] {
  const written = [...c.skills.values()].filter((s) => !s.outline);
  return written.flatMap((skill) => {
    const known = topoOrder(c, [skill.id]).flatMap((id) => c.skills.get(id) ?? []);
    return [...chordErrors(skill, known), ...techniqueErrors(skill, known), ...labelErrors(skill)].map((e) => `${skill.id}: ${e}`);
  });
}

interface Shape {
  name: string;
  frets: string;
  fingers?: string;
}

function shapesIn(body: string): Shape[] {
  return [...body.matchAll(/<(?:ChordDiagram|CleanStrums)\b([^>]*)>/g)].map(([, props]) => {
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

function chordErrors(skill: SkillMeta, known: SkillMeta[]): string[] {
  const taught = known.flatMap((s) => s.newChords.map((entry) => entry.split('/')));
  const isTaught = ({ frets, fingers }: Shape) =>
    taught.some(([f, g]) => movable(f) === movable(frets) && (fingers === undefined || g === undefined || g === fingers));
  const errors = shapesIn(skill.body)
    .filter((s) => !isTaught(s))
    .map((s) => `Uses the chord shape ${s.name} "${s.frets}/${s.fingers ?? ''}", which no lesson it requires teaches. If this one does, add it to newChords`);

  const names = new Set(known.flatMap((s) => shapesIn(s.body)).map((s) => plainName(s.name)));
  for (const [, from, to] of skill.body.matchAll(/<ChangeTimer from="([^"]*)" to="([^"]*)"/g))
    for (const name of [from, to]) if (!names.has(plainName(name))) errors.push(`Times changes to ${name}, which no lesson it requires teaches`);
  return [...new Set(errors)];
}

/** Things a lesson can use that have a lesson of their own, and how to spot them. */
const TECHNIQUES: { name: string; taughtIn: string[]; inTab?: RegExp; inBody?: RegExp }[] = [
  { name: 'a strum', taughtIn: ['first-strum', 'open-chord-em'], inTab: /\{[^}]*\bbd\b/ },
  { name: 'a strum on two strings', taughtIn: ['two-string-strums', 'power-chords'], inTab: /\((?:\d+\.\d\s+){1}\d+\.\d\)\.\d+\{[^}]*\bb[du]\b/ },
  { name: 'an upstroke strum', taughtIn: ['strumming-eighth-notes'], inTab: /\{[^}]*\bbu\b/ },
  { name: 'eighth notes', taughtIn: ['strumming-eighth-notes'], inTab: /\.8\b|:8\b/ },
  { name: 'sixteenth notes', taughtIn: ['sixteenth-note-picking', 'sixteenth-note-strumming', 'reading-standard-notation'], inTab: /\.16\b|:16\b/ },
  { name: 'half or whole notes', taughtIn: ['long-and-short-notes', 'counting-beats', 'holding-the-guitar', 'tuning-the-guitar', 'fretting-a-clean-note', 'one-finger-per-fret', 'reading-tab', 'picking-single-strings', 'open-chord-em', 'first-strum'], inTab: /\)\.[12]\b/ },
  { name: 'swung notes', taughtIn: ['swing'], inTab: /triplet8th/ },
  { name: 'three beats in a bar', taughtIn: ['three-beats-in-a-bar'], inTab: /\\ts 3 4/ },
  { name: '6/8', taughtIn: ['six-eight-time'], inTab: /\\ts (?:6|12) 8/ },
  { name: 'a hammer-on or pull-off', taughtIn: ['hammer-ons'], inTab: /\{(?:[^}]*\s)?h\b/ },
  { name: 'a slide', taughtIn: ['slides'], inTab: /\{(?:[^}]*\s)?(?:sl|ss|sib|sia|sou|sod)\b/ },
  { name: 'a bend', taughtIn: ['string-bending'], inTab: /\{(?:[^}]*\s)?b \(/ },
  { name: 'vibrato', taughtIn: ['vibrato'], inTab: /\{(?:[^}]*\s)?v\b/ },
  { name: 'palm muting', taughtIn: ['palm-muting'], inTab: /\{(?:[^}]*\s)?pm\b/ },
  { name: 'a muted strum', taughtIn: ['muting-unused-strings', 'percussive-muting'], inTab: /\bx\.\d/ },
  { name: 'loudness marks', taughtIn: ['accents'], inTab: /\bdy\b/ },
  { name: 'strum arrows', taughtIn: ['reading-strum-arrows'], inBody: /<StrumPattern\b/ },
  { name: 'one-minute changes', taughtIn: ['changing-chords'], inBody: /<ChangeTimer\b/ },
  { name: 'note names on a chord chart', taughtIn: ['notes-in-a-chord'], inBody: /<ChordDiagram\b[^>]*\snotes\b/ },
  { name: 'Roman numerals', taughtIn: ['chords-in-a-key'], inBody: /(?<![\w♭/-])(?:♭?(?:III|II|IV|VII|VI)|iii|ii|iv|vi)(?![\w-])/ },
];

/** Prose and labels, without the parts of tags that nobody reads. */
function readable(body: string): string {
  return body.replace(/\b(?:tex|scoreKey|url|kind)="[^"]*"/g, ' ').replace(/\]\([^)]*\)/g, ' ');
}

function techniqueErrors(skill: SkillMeta, known: SkillMeta[]): string[] {
  const ids = new Set(known.map((s) => s.id));
  const tabs = extractTex(skill.body);
  const body = readable(skill.body);
  return TECHNIQUES.filter(({ taughtIn, inTab, inBody }) => {
    const used = (inTab && tabs.some((t) => inTab.test(t.replace(/'[^']*'/g, '')))) || inBody?.test(body);
    return used && !taughtIn.some((id) => ids.has(id));
  }).map(({ name, taughtIn }) => `Uses ${name}, but doesn't require "${taughtIn[0]}"`);
}

/** The name of the chord is what most people read, so every bar with a strummed chord starts with one. */
function labelErrors(skill: SkillMeta): string[] {
  return extractTex(skill.body).flatMap((tex) =>
    tex.split('|').flatMap((bar, i) => {
      const strums = [...bar.matchAll(/\(([^()]*)\)\.\d+(\{[^}]*\bb[du]\b[^}]*\})/g)];
      const chord = strums.find(([, notes]) => notes.trim().split(/\s+/).length >= 4 && /(?:^|\s)[1-9]\d*\.\d/.test(notes));
      return chord && !/\b(?:ch|txt) '/.test(bar) ? [`Bar ${i + 1} of a tab has no chord name (write {bd ch 'Em'} on its first strum): ${bar.trim().slice(-60)}`] : [];
    }),
  );
}
