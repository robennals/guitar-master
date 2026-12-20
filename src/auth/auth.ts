import { betterAuth } from 'better-auth';
import { drizzleAdapter, type DB } from 'better-auth/adapters/drizzle';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins/email-otp';
import * as schema from '@/db/schema';
import { sendPin } from './send-pin';

type SendFn = (email: string, otp: string) => Promise<void>;

/** Works with any Drizzle Postgres database: node-postgres in the app, PGlite in tests. */
export function createAuth(db: DB, send: SendFn = (email, otp) => sendPin(email, otp)) {
  return betterAuth({
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        sendVerificationOTP: async ({ email, otp }) => send(email, otp),
      }),
      nextCookies(),
    ],
  });
}
