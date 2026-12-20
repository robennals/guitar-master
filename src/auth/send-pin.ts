import { Resend } from 'resend';

interface EmailSender {
  emails: {
    send(msg: { from: string; to: string; subject: string; text: string }): Promise<{ error: { message: string } | null }>;
  };
}

export interface SendPinOptions {
  apiKey?: string;
  from?: string;
  log?: (message: string) => void;
  /** Injected in tests; defaults to a real Resend client. */
  resend?: EmailSender;
}

/** Emails are case-insensitive for sign-in: ' Rob@X.com ' and 'rob@x.com' are one account. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Only filled in when PINs are logged instead of emailed (local dev and e2e tests).
const lastPins = new Map<string, string>();

export function lastPinFor(email: string): string | undefined {
  return lastPins.get(normalizeEmail(email));
}

/**
 * Sends a sign-in PIN by email through Resend. Without an API key (local
 * development) it prints the PIN to the server log instead.
 */
export async function sendPin(email: string, otp: string, opts: SendPinOptions = {}): Promise<void> {
  const apiKey = opts.apiKey ?? process.env.RESEND_API_KEY;
  if (!apiKey) {
    lastPins.set(normalizeEmail(email), otp);
    (opts.log ?? console.log)(`[sign-in] PIN for ${email}: ${otp}`);
    return;
  }
  const client: EmailSender = opts.resend ?? new Resend(apiKey);
  const { error } = await client.emails.send({
    from: opts.from ?? process.env.EMAIL_FROM ?? 'Guitar Master <onboarding@resend.dev>',
    to: email,
    subject: 'Your Guitar Master sign-in code',
    text: `Your sign-in code is ${otp}\n\nIt expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
  });
  if (error) throw new Error(`Could not send sign-in email: ${error.message}`);
}
