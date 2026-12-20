'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/auth/client';
import { useProgress } from '@/progress/ProgressProvider';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/skills', label: 'Skills' },
  { href: '/songs', label: 'Songs' },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, email, error } = useProgress();
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-2">
        <Link href="/" className="mr-4 font-bold text-amber-700">Guitar Master</Link>
        {LINKS.map((l) => {
          const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={`rounded-md px-3 py-2 ${active ? 'bg-stone-100 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}>
              {l.label}
            </Link>
          );
        })}
        <span className="ml-auto text-sm text-stone-600">
          {mode === 'account' ? (
            <>
              {email}{' '}
              <button
                type="button"
                className="ml-2 underline"
                onClick={async () => { await authClient.signOut(); router.refresh(); }}
              >
                Sign out
              </button>
            </>
          ) : mode === 'guest' ? (
            <>
              Guest — progress saved in this browser.{' '}
              <Link className="underline" href={`/sign-in?next=${encodeURIComponent(pathname)}`}>Sign in</Link> to keep it across devices.
            </>
          ) : null}
        </span>
      </nav>
      {error && <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">{error}</p>}
    </header>
  );
}
