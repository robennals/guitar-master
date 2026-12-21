import { Suspense } from 'react';
import { LogoMark } from '@/components/Nav';
import { SignInForm } from './SignInForm';

export const metadata = { title: 'Sign in · Guitar Master' };

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-stone-900/5">
        <LogoMark className="mb-6 h-10 w-10" />
        <h1 className="mb-2 font-display text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mb-6 text-stone-600">We&apos;ll email you a 6-digit code. No password needed.</p>
        <Suspense>
          <SignInForm />
        </Suspense>
      </div>
    </main>
  );
}
