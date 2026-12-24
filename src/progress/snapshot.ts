import { z } from 'zod';

/**
 * Everything a learner has recorded. Guests keep it in localStorage; signed-in
 * learners keep it in the database, and the same shape travels between the two.
 */
export interface ProgressSnapshot {
  skills: string[];
  /** `${songId}:${part}` keys; part is an arrangement id or a depth name. */
  songParts: string[];
  targets: { songId: string; part: string }[];
  scores: Record<string, number>;
}

export type ProgressChange =
  | { kind: 'skill'; id: string; done: boolean }
  /** Marks several skills done at once, for passing a level's test. */
  | { kind: 'skills'; ids: string[] }
  | { kind: 'songPart'; songId: string; part: string; done: boolean }
  | { kind: 'target'; songId: string; part: string; on: boolean }
  | { kind: 'score'; key: string; score: number };

export const LOCAL_KEY = 'guitar-master:progress:v1';

const snapshotSchema = z.object({
  skills: z.array(z.string()),
  songParts: z.array(z.string()),
  targets: z.array(z.object({ songId: z.string(), part: z.string() })),
  scores: z.record(z.string(), z.number()),
});

export const changeSchema: z.ZodType<ProgressChange> = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('skill'), id: z.string(), done: z.boolean() }),
  z.object({ kind: z.literal('skills'), ids: z.array(z.string()) }),
  z.object({ kind: z.literal('songPart'), songId: z.string(), part: z.string(), done: z.boolean() }),
  z.object({ kind: z.literal('target'), songId: z.string(), part: z.string(), on: z.boolean() }),
  z.object({ kind: z.literal('score'), key: z.string(), score: z.number().int().min(0) }),
]);

export { snapshotSchema };

export function emptySnapshot(): ProgressSnapshot {
  return { skills: [], songParts: [], targets: [], scores: {} };
}

function toggle(list: string[], item: string, on: boolean): string[] {
  const without = list.filter((x) => x !== item);
  return on ? [...without, item] : without;
}

export function applyChange(s: ProgressSnapshot, c: ProgressChange): ProgressSnapshot {
  switch (c.kind) {
    case 'skill':
      return { ...s, skills: toggle(s.skills, c.id, c.done) };
    case 'skills':
      return { ...s, skills: [...new Set([...s.skills, ...c.ids])] };
    case 'songPart':
      return { ...s, songParts: toggle(s.songParts, `${c.songId}:${c.part}`, c.done) };
    case 'target': {
      const others = s.targets.filter((t) => !(t.songId === c.songId && t.part === c.part));
      return { ...s, targets: c.on ? [...others, { songId: c.songId, part: c.part }] : others };
    }
    case 'score':
      return { ...s, scores: { ...s.scores, [c.key]: Math.max(s.scores[c.key] ?? 0, c.score) } };
  }
}

/** Combines two learners' worth of progress: union of everything, best of each score. */
export function mergeSnapshots(a: ProgressSnapshot, b: ProgressSnapshot): ProgressSnapshot {
  const targets = [...a.targets];
  for (const t of b.targets) if (!targets.some((x) => x.songId === t.songId && x.part === t.part)) targets.push(t);
  const scores = { ...a.scores };
  for (const [k, v] of Object.entries(b.scores)) scores[k] = Math.max(scores[k] ?? 0, v);
  return {
    skills: [...new Set([...a.skills, ...b.skills])],
    songParts: [...new Set([...a.songParts, ...b.songParts])],
    targets,
    scores,
  };
}

export function isEmpty(s: ProgressSnapshot): boolean {
  return !s.skills.length && !s.songParts.length && !s.targets.length && !Object.keys(s.scores).length;
}

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Reads guest progress; anything missing or unreadable counts as no progress. */
export function loadLocal(storage: KeyValueStorage): ProgressSnapshot {
  try {
    const parsed = snapshotSchema.safeParse(JSON.parse(storage.getItem(LOCAL_KEY) ?? 'null'));
    return parsed.success ? parsed.data : emptySnapshot();
  } catch {
    return emptySnapshot();
  }
}

export function saveLocal(storage: KeyValueStorage, s: ProgressSnapshot): void {
  storage.setItem(LOCAL_KEY, JSON.stringify(s));
}

/**
 * Applies a guest's change on top of what's in storage now, not what this tab
 * loaded earlier, so two open tabs can't overwrite each other's progress.
 */
export function applyLocalChange(storage: KeyValueStorage, change: ProgressChange): ProgressSnapshot {
  const after = applyChange(loadLocal(storage), change);
  saveLocal(storage, after);
  return after;
}

export function clearLocal(storage: KeyValueStorage): void {
  storage.removeItem(LOCAL_KEY);
}
