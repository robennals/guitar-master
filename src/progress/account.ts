import 'server-only';
import { getSessionUser } from '@/auth/server';
import { getDb } from '@/db/client';
import { getSnapshot } from '@/db/progress';
import type { ProgressSnapshot } from './snapshot';

export interface AccountProgress {
  email: string;
  snapshot: ProgressSnapshot;
}

/** The signed-in learner's saved progress, or null for a guest. */
export async function getAccountProgress(): Promise<AccountProgress | null> {
  const user = await getSessionUser();
  return user ? { email: user.email, snapshot: await getSnapshot(getDb(), user.id) } : null;
}
