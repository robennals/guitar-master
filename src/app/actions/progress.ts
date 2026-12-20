'use server';
import { getSessionUser } from '@/auth/server';
import { getDb } from '@/db/client';
import { applyChangeToDb, getSnapshot, importSnapshot } from '@/db/progress';
import { changeSchema, snapshotSchema, type ProgressChange, type ProgressSnapshot } from '@/progress/snapshot';

export type SaveResult = { ok: true } | { ok: false; reason: 'signed-out' | 'invalid' };

/** Saves one change for the signed-in learner. Guests save in the browser instead. */
export async function saveProgressChange(change: ProgressChange): Promise<SaveResult> {
  const parsed = changeSchema.safeParse(change);
  if (!parsed.success) return { ok: false, reason: 'invalid' };
  const user = await getSessionUser();
  if (!user) return { ok: false, reason: 'signed-out' };
  await applyChangeToDb(getDb(), user.id, parsed.data);
  return { ok: true };
}

/** Merges progress made as a guest into the signed-in account; returns the account's full progress. */
export async function importGuestProgress(snapshot: ProgressSnapshot): Promise<ProgressSnapshot | null> {
  const user = await getSessionUser();
  const parsed = snapshotSchema.safeParse(snapshot);
  if (!user || !parsed.success) return null;
  await importSnapshot(getDb(), user.id, parsed.data);
  return getSnapshot(getDb(), user.id);
}
