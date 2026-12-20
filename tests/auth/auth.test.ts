import { expect, test } from 'vitest';
import { createAuth } from '@/auth/auth';
import { createTestDb } from '../helpers/test-db';

test('signs in with an emailed PIN, creating the user', async () => {
  const db = await createTestDb();
  const pins: Record<string, string> = {};
  const auth = createAuth(db, async (email, otp) => { pins[email] = otp; });

  await auth.api.sendVerificationOTP({ body: { email: 'rob@example.com', type: 'sign-in' } });
  expect(pins['rob@example.com']).toMatch(/^\d{6}$/);

  const result = await auth.api.signInEmailOTP({ body: { email: 'rob@example.com', otp: pins['rob@example.com'] } });
  expect(result.user.email).toBe('rob@example.com');
  expect(result.token).toBeTruthy();
});

test('rejects a wrong PIN', async () => {
  const db = await createTestDb();
  const auth = createAuth(db, async () => {});
  await auth.api.sendVerificationOTP({ body: { email: 'rob@example.com', type: 'sign-in' } });
  await expect(auth.api.signInEmailOTP({ body: { email: 'rob@example.com', otp: '000000' } })).rejects.toThrow();
});
