import { Suspense } from 'react';
import { SignInForm } from './SignInForm';

export const metadata = { title: 'Sign in · Guitar Master' };

export default function SignInPage() {
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="mb-2 text-2xl font-semibold">Sign in</h1>
      <p className="mb-6 text-stone-600">We&apos;ll email you a 6-digit code. No password needed.</p>
      <Suspense>
        <SignInForm />
      </Suspense>
    </main>
  );
}
