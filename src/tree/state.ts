import { AREAS, type Area, type Arrangement, type Depth } from '@/content/types';

/** Just the parts of the content the tree rules need, so client pages can pass summaries. */
export interface TreeContent {
  skills: Map<string, { id: string; requires: string[] }>;
  songs: Map<string, { id: string; unlocksAfter: string[]; arrangements: Arrangement[]; depths: Record<Depth, string[]> }>;
}

export type SkillState = 'done' | 'available' | 'locked';
export type SongState = 'done' | 'available' | 'locked';
export type SongPart = { arrangement: string } | { depth: Depth };

/**
 * Works out each skill's state from the learner's done set.
 * Done always wins (un-marking a prerequisite never un-does later skills);
 * a skill is available once all its prerequisites are done.
 * Done ids that no longer exist in the content are ignored.
 */
export function skillStates(c: TreeContent, done: Set<string>): Map<string, SkillState> {
  const states = new Map<string, SkillState>();
  for (const skill of c.skills.values()) {
    if (done.has(skill.id)) states.set(skill.id, 'done');
    else states.set(skill.id, missingPrerequisites(c, done, skill.id).length ? 'locked' : 'available');
  }
  return states;
}

/** The direct prerequisites of a skill that aren't done yet: what stands between the learner and unlocking it. */
export function missingPrerequisites(c: TreeContent, done: Set<string>, skillId: string): string[] {
  return (c.skills.get(skillId)?.requires ?? []).filter((r) => !done.has(r));
}

/** Returns one cycle as a path that starts and ends on the same id, or null if there is none. */
export function findCycle(edges: Map<string, string[]>): string[] | null {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  function visit(id: string): string[] | null {
    if (visiting.has(id)) return [...stack.slice(stack.indexOf(id)), id];
    if (visited.has(id)) return null;
    visiting.add(id);
    stack.push(id);
    for (const next of edges.get(id) ?? []) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  }

  for (const id of edges.keys()) {
    const cycle = visit(id);
    if (cycle) return cycle;
  }
  return null;
}

/** The given skills plus all their prerequisites (transitively), prerequisites first. */
export function topoOrder(c: TreeContent, ids: string[]): string[] {
  const order: string[] = [];
  const seen = new Set<string>();
  function visit(id: string) {
    if (seen.has(id)) return;
    seen.add(id);
    for (const r of c.skills.get(id)?.requires ?? []) visit(r);
    if (c.skills.has(id)) order.push(id);
  }
  ids.forEach(visit);
  return order;
}

/**
 * Every skill in a sensible order to learn them: by level, then area, then
 * content order — except that each skill's prerequisites always come before it.
 */
export function learningOrder(c: TreeContent, skills: { id: string; level: number; area: Area }[]): string[] {
  const byPlace = [...skills].sort((a, b) => a.level - b.level || AREAS.indexOf(a.area) - AREAS.indexOf(b.area));
  return topoOrder(c, byPlace.map((s) => s.id));
}

/** The lessons to do next, in the order to learn them: those written, not done, and with every prerequisite done. */
export function nextLessons<S extends { id: string; level: number; area: Area; outline: boolean }>(c: TreeContent, skills: Map<string, S>, done: Set<string>): S[] {
  const states = skillStates(c, done);
  return learningOrder(c, [...skills.values()])
    .map((id) => skills.get(id)!)
    .filter((s) => states.get(s.id) === 'available' && !s.outline);
}

/** What marking a skill done has just opened up. */
export interface Unlocked<S> {
  /** The lessons that were waiting for it, and nothing else. */
  lessons: S[];
  /** Songs with an arrangement that can be played now, and none that could be before. */
  songIds: string[];
}

export function unlockedBy<S extends { id: string; level: number; area: Area; outline: boolean; requires: string[] }>(c: TreeContent, skills: Map<string, S>, done: Set<string>, skillId: string): Unlocked<S> {
  const before = new Set(done);
  before.delete(skillId);
  const canPlay = (a: Arrangement, known: Set<string>) => a.requires.every((r) => known.has(r));
  return {
    lessons: nextLessons(c, skills, done).filter((s) => s.requires.includes(skillId)),
    songIds: [...c.songs.values()]
      .filter((song) => song.arrangements.some((a) => canPlay(a, done)) && !song.arrangements.some((a) => canPlay(a, before)))
      .map((song) => song.id),
  };
}

export function requiredForPart(c: TreeContent, songId: string, part: SongPart): string[] {
  const song = c.songs.get(songId);
  if (!song) return [];
  if ('arrangement' in part) return song.arrangements.find((a) => a.id === part.arrangement)?.requires ?? [];
  return song.depths[part.depth];
}

/** Skills still to learn before a song part, in a sensible learning order. */
export function pathToTarget(c: TreeContent, done: Set<string>, songId: string, part: SongPart): string[] {
  return topoOrder(c, requiredForPart(c, songId, part)).filter((id) => !done.has(id));
}

export function songPartProgress(done: Set<string>, required: string[]): { done: number; total: number } {
  return { done: required.filter((id) => done.has(id)).length, total: required.length };
}

/**
 * A song is done once its easiest arrangement is marked done, and available
 * once every song listed in unlocksAfter is done.
 * songDone holds `${songId}:${part}` keys.
 */
export function songStates(c: TreeContent, songDone: Set<string>): Map<string, SongState> {
  const isDone = (id: string) => {
    const first = c.songs.get(id)?.arrangements[0];
    return first !== undefined && songDone.has(`${id}:${first.id}`);
  };
  const states = new Map<string, SongState>();
  for (const song of c.songs.values()) {
    if (isDone(song.id)) states.set(song.id, 'done');
    else states.set(song.id, song.unlocksAfter.every(isDone) ? 'available' : 'locked');
  }
  return states;
}
