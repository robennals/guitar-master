import { lessonProblems, readLesson } from '@/lesson/cards';
import { checkTex, unevenBar } from '@/music/tex';
import { findCycle } from '@/tree/state';
import { fullTabErrors, fullTabTex } from './full-tab';
import { fullTabWords } from './song-words';
import { DEPTHS, type Content, type SongMeta } from './types';

const TEX_ATTRIBUTE = /tex=(?:"([^"]*)"|\{`([\s\S]*?)`\}|\{"([^"]*)"\})/g;
const TEX_FENCE = /```alphatex\n([\s\S]*?)```/g;

/** Every alphaTex snippet in an MDX body: tex="..." / tex={`...`} props and ```alphatex fences. */
export function extractTex(body: string): string[] {
  const found: string[] = [];
  for (const m of body.matchAll(TEX_ATTRIBUTE)) found.push(m[1] ?? m[2] ?? m[3]);
  for (const m of body.matchAll(TEX_FENCE)) found.push(m[1]);
  // Inside template literals lessons write \\ for a single backslash.
  return found.map((t) => t.replace(/\\\\/g, '\\'));
}

/** Ways a lesson's body breaks the card format. */
function cardErrors(body: string): string[] {
  try {
    return lessonProblems(readLesson(body));
  } catch (e) {
    return [e instanceof Error ? e.message : String(e)];
  }
}

/** What's wrong with the words to a song's full tab, if anything. */
function wordsError(song: SongMeta, arrangement: string): string | null {
  try {
    fullTabWords(song, arrangement);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** Checks links between lessons and songs, cycles, and every tab snippet. Returns readable errors. */
export function validateContent(c: Content): string[] {
  const errors: string[] = [];
  const hasSkill = (id: string) => c.skills.has(id);

  for (const s of c.skills.values()) {
    for (const r of s.requires) {
      const req = c.skills.get(r);
      if (!req) errors.push(`Skill "${s.id}" requires unknown skill "${r}" (${s.filePath})`);
      else if (req.place >= s.place) errors.push(`Skill "${s.id}" comes before "${r}" in content/course.yaml, but requires it (${s.filePath})`);
    }
    if (s.outline && s.body) errors.push(`Skill "${s.id}" is marked outline but has a lesson body (${s.filePath})`);
    if (!s.outline && !s.body) errors.push(`Skill "${s.id}" has no lesson body; mark it outline: true (${s.filePath})`);
    if (!s.outline && s.body) errors.push(...cardErrors(s.body).map((e) => `${e} (${s.filePath})`));
  }

  for (const song of c.songs.values()) {
    const where = `(${song.filePath})`;
    for (const id of song.unlocksAfter) if (!c.songs.has(id)) errors.push(`Song "${song.id}" unlocksAfter unknown song "${id}" ${where}`);
    const tabProblems = fullTabErrors(song);
    errors.push(...tabProblems.map((e) => `Song "${song.id}": ${e} ${where}`));
    for (const a of song.arrangements) {
      if (!a.fullTab || tabProblems.length) continue;
      const tex = fullTabTex(a.fullTab);
      const problem = checkTex(tex) ?? unevenBar(tex) ?? wordsError(song, a.id);
      if (problem) errors.push(`Song "${song.id}" full tab "${a.id}": ${problem} ${where}`);
    }
    for (const a of song.arrangements)
      for (const r of a.requires) if (!hasSkill(r)) errors.push(`Song "${song.id}" arrangement "${a.id}" requires unknown skill "${r}" ${where}`);
    for (const d of DEPTHS)
      for (const r of song.depths[d]) if (!hasSkill(r)) errors.push(`Song "${song.id}" depth "${d}" requires unknown skill "${r}" ${where}`);
  }

  const skillCycle = findCycle(new Map([...c.skills.values()].map((s) => [s.id, s.requires])));
  if (skillCycle) errors.push(`Skill prerequisites form a cycle: ${skillCycle.join(' → ')}`);
  const songCycle = findCycle(new Map([...c.songs.values()].map((s) => [s.id, s.unlocksAfter])));
  if (songCycle) errors.push(`Song order forms a cycle: ${songCycle.join(' → ')}`);

  for (const item of [...c.skills.values(), ...c.songs.values()]) {
    for (const m of item.body.matchAll(/tex=\{`([\s\S]*?)`\}/g)) {
      if (/(^|[^\\])\\(?!\\)/.test(m[1]))
        errors.push(`Single backslash inside tex={\`...\`} in ${item.filePath}: write \\\\ (JavaScript would eat a single one), or use tex="..."`);
    }
    for (const tex of extractTex(item.body)) {
      const problem = checkTex(tex);
      if (problem) errors.push(`Bad alphaTex in ${item.filePath}: ${problem}\n  ${tex.trim().slice(0, 120)}`);
    }
  }
  return errors;
}
