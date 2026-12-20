import 'server-only';
import { headers } from 'next/headers';
import { getDb } from '@/db/client';
import { createAuth } from './auth';

export const auth = createAuth(getDb());

export interface SessionUser {
  id: string;
  email: string;
}

/** The signed-in learner, or null. For server components and server actions. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? { id: session.user.id, email: session.user.email } : null;
}
