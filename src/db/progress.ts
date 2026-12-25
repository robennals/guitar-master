import { and, eq, sql } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type { ProgressChange, ProgressSnapshot } from '@/progress/snapshot';
import * as schema from './schema';
import { exerciseScores, skillProgress, songProgress, songTargets } from './schema';

/** Any Drizzle Postgres database with our schema (node-postgres in the app, PGlite in tests). */
export type ProgressDb = PgDatabase<PgQueryResultHKT, typeof schema>;

export async function getDoneSkills(db: ProgressDb, userId: string): Promise<Set<string>> {
  const rows = await db.select({ id: skillProgress.skillId }).from(skillProgress).where(eq(skillProgress.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export async function setSkillDone(db: ProgressDb, userId: string, skillId: string, done: boolean): Promise<void> {
  if (done) await db.insert(skillProgress).values({ userId, skillId }).onConflictDoNothing();
  else await db.delete(skillProgress).where(and(eq(skillProgress.userId, userId), eq(skillProgress.skillId, skillId)));
}

async function setSkillsDone(db: ProgressDb, userId: string, skillIds: string[]): Promise<void> {
  if (!skillIds.length) return;
  await db.insert(skillProgress).values(skillIds.map((skillId) => ({ userId, skillId }))).onConflictDoNothing();
}

/** Done song parts as `${songId}:${part}` keys. */
export async function getSongDone(db: ProgressDb, userId: string): Promise<Set<string>> {
  const rows = await db.select().from(songProgress).where(eq(songProgress.userId, userId));
  return new Set(rows.map((r) => `${r.songId}:${r.part}`));
}

export async function setSongPartDone(db: ProgressDb, userId: string, songId: string, part: string, done: boolean): Promise<void> {
  if (done) await db.insert(songProgress).values({ userId, songId, part }).onConflictDoNothing();
  else
    await db
      .delete(songProgress)
      .where(and(eq(songProgress.userId, userId), eq(songProgress.songId, songId), eq(songProgress.part, part)));
}

export async function getTargets(db: ProgressDb, userId: string): Promise<{ songId: string; part: string }[]> {
  return db
    .select({ songId: songTargets.songId, part: songTargets.part })
    .from(songTargets)
    .where(eq(songTargets.userId, userId))
    .orderBy(songTargets.createdAt);
}

export async function setTarget(db: ProgressDb, userId: string, songId: string, part: string, on: boolean): Promise<void> {
  if (on) await db.insert(songTargets).values({ userId, songId, part }).onConflictDoNothing();
  else
    await db
      .delete(songTargets)
      .where(and(eq(songTargets.userId, userId), eq(songTargets.songId, songId), eq(songTargets.part, part)));
}

export async function getBestScore(db: ProgressDb, userId: string, key: string): Promise<number | null> {
  const [row] = await db
    .select({ best: exerciseScores.best })
    .from(exerciseScores)
    .where(and(eq(exerciseScores.userId, userId), eq(exerciseScores.exerciseKey, key)));
  return row?.best ?? null;
}

/** Saves a score and returns the learner's best for that exercise (scores only ever go up). */
export async function recordScore(db: ProgressDb, userId: string, key: string, score: number): Promise<number> {
  const [row] = await db
    .insert(exerciseScores)
    .values({ userId, exerciseKey: key, best: score })
    .onConflictDoUpdate({
      target: [exerciseScores.userId, exerciseScores.exerciseKey],
      set: { best: sql`greatest(${exerciseScores.best}, excluded.best)`, updatedAt: new Date() },
    })
    .returning({ best: exerciseScores.best });
  return row.best;
}

export async function getSnapshot(db: ProgressDb, userId: string): Promise<ProgressSnapshot> {
  const [skills, songParts, targets, scores] = await Promise.all([
    getDoneSkills(db, userId),
    getSongDone(db, userId),
    getTargets(db, userId),
    db.select().from(exerciseScores).where(eq(exerciseScores.userId, userId)),
  ]);
  return {
    skills: [...skills],
    songParts: [...songParts],
    targets,
    scores: Object.fromEntries(scores.map((r) => [r.exerciseKey, r.best])),
  };
}

export async function applyChangeToDb(db: ProgressDb, userId: string, c: ProgressChange): Promise<void> {
  switch (c.kind) {
    case 'skill':
      return setSkillDone(db, userId, c.id, c.done);
    case 'skills':
      return setSkillsDone(db, userId, c.ids);
    case 'songPart':
      return setSongPartDone(db, userId, c.songId, c.part, c.done);
    case 'target':
      return setTarget(db, userId, c.songId, c.part, c.on);
    case 'score':
      await recordScore(db, userId, c.key, c.score);
  }
}

/** Adds a guest's progress to an account (nothing in the account is removed; scores keep the best). */
export async function importSnapshot(db: ProgressDb, userId: string, s: ProgressSnapshot): Promise<void> {
  const songParts = s.songParts.flatMap((key) => {
    const [songId, part] = key.split(':');
    return songId && part ? [{ songId, part }] : [];
  });
  await db.transaction(async (tx) => {
    if (s.skills.length) await tx.insert(skillProgress).values(s.skills.map((skillId) => ({ userId, skillId }))).onConflictDoNothing();
    if (songParts.length)
      await tx.insert(songProgress).values(songParts.map((p) => ({ userId, ...p }))).onConflictDoNothing();
    if (s.targets.length) await tx.insert(songTargets).values(s.targets.map((t) => ({ userId, ...t }))).onConflictDoNothing();
    for (const [key, score] of Object.entries(s.scores)) await recordScore(tx, userId, key, score);
  });
}
