'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/auth/client';
import { normalizeEmail, pinErrorMessage } from '@/auth/pin';
import { safeNextPath } from '@/lib/safe-next-path';

export function SignInForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [step, setStep] = useState<'email' | 'pin'>('email');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: normalizeEmail(email), type: 'sign-in' });
    setBusy(false);
    if (error) setError(error.message ?? 'Could not send the code. Try again.');
    else setStep('pin');
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({ email: normalizeEmail(email), otp: pin.trim() });
    setBusy(false);
    if (error) {
      setError(pinErrorMessage(error.code));
      return;
    }
    router.replace(next);
    router.refresh();
  }

  const input = 'w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-lg outline-none transition focus:border-amber-500 focus:ring-4 focus:ring-amber-500/15';
  const button = 'w-full rounded-full bg-amber-500 px-4 py-3 font-semibold text-stone-950 shadow-sm shadow-amber-500/30 transition hover:bg-amber-400 disabled:opacity-50';

  if (step === 'email') {
    return (
      <form onSubmit={sendCode} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <input className={input} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className={button} disabled={busy}>Send code</button>
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <p className="text-stone-700">We sent a code to <strong>{normalizeEmail(email)}</strong>.</p>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">6-digit code</span>
        <input
          className={`${input} tracking-[0.5em]`}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
        />
      </label>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button className={button} disabled={busy}>Sign in</button>
      <button type="button" className="w-full py-2 text-sm text-stone-600 underline" onClick={() => { setStep('email'); setPin(''); setError(null); }}>
        Use a different email or send a new code
      </button>
    </form>
  );
}
