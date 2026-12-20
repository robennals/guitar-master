/** Emails are case-insensitive for sign-in: ' Rob@X.com ' and 'rob@x.com' are one account. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** What to tell the learner when a PIN is refused, keyed by Better Auth's error code. */
export function pinErrorMessage(code: string | undefined): string {
  if (code === 'OTP_EXPIRED' || code === 'TOO_MANY_ATTEMPTS') return 'This code has expired — send a new one.';
  return "That code didn't match — check it or send a new one.";
}
