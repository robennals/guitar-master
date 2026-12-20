import { describe, expect, test, vi } from 'vitest';
import { lastPinFor, sendPin } from '@/auth/send-pin';
import { normalizeEmail, pinErrorMessage } from '@/auth/pin';

describe('sendPin', () => {
  test('logs PIN when no api key', async () => {
    const lines: string[] = [];
    await sendPin('rob@example.com', '123456', { apiKey: '', log: (m) => lines.push(m) });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('rob@example.com');
    expect(lines[0]).toContain('123456');
  });

  test('remembers the last logged PIN per email', async () => {
    await sendPin('a@example.com', '111111', { apiKey: '', log: () => {} });
    await sendPin('a@example.com', '222222', { apiKey: '', log: () => {} });
    expect(lastPinFor('A@example.com')).toBe('222222');
  });

  test('sends via Resend when key present', async () => {
    const sent: { from: string; to: string; subject: string; text: string }[] = [];
    await sendPin('rob@example.com', '654321', {
      apiKey: 're_test',
      from: 'Guitar Master <pin@example.com>',
      resend: { emails: { send: async (m) => { sent.push(m); return { error: null }; } } },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('rob@example.com');
    expect(sent[0].from).toBe('Guitar Master <pin@example.com>');
    expect(sent[0].subject).toBe('Your Guitar Master sign-in code');
    expect(sent[0].text).toContain('654321');
  });

  test('throws when Resend reports an error', async () => {
    await expect(
      sendPin('rob@example.com', '654321', {
        apiKey: 're_test',
        resend: { emails: { send: async () => ({ error: { message: 'domain not verified' } }) } },
      }),
    ).rejects.toThrow(/domain not verified/);
  });
});

test('normalizes email', () => {
  expect(normalizeEmail(' Rob@X.com ')).toBe('rob@x.com');
});

test('refuses to log PINs in production when no api key is set', async () => {
  const log = vi.fn();
  await expect(sendPin('a@b.com', '123456', { log, production: true })).rejects.toThrow(/RESEND_API_KEY/);
  expect(log).not.toHaveBeenCalled();
});

test('explains expired and used-up PINs differently from wrong ones', () => {
  expect(pinErrorMessage('INVALID_OTP')).toMatch(/didn't match/);
  expect(pinErrorMessage('OTP_EXPIRED')).toMatch(/expired.*send a new one/i);
  expect(pinErrorMessage('TOO_MANY_ATTEMPTS')).toMatch(/send a new one/i);
  expect(pinErrorMessage(undefined)).toMatch(/didn't match/);
});
