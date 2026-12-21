'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/auth/client';
import { useProgress } from '@/progress/ProgressProvider';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/skills', label: 'Skills' },
  { href: '/songs', label: 'Songs' },
  { href: '/chords', label: 'Chords' },
  { href: '/sequences', label: 'Sequences' },
];

/** The app's mark: a guitar pick with three strings across it. */
export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="gm-pick" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#c2410c" />
        </linearGradient>
      </defs>
      <path d="M16 30c-5-4.2-11-10.6-11-17.2C5 7 10 3 16 3s11 4 11 9.8C27 19.4 21 25.8 16 30Z" fill="url(#gm-pick)" />
      <path d="M8 11.5h16M7.5 15.5h17M9 19.5h14" stroke="white" strokeOpacity=".75" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, email, error } = useProgress();
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-[#faf8f5]/80 backdrop-blur-md print:hidden">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 sm:gap-2">
        <Link href="/" className="mr-2 flex items-center gap-2 sm:mr-6">
          <LogoMark />
          <span className="hidden font-display text-lg font-semibold tracking-tight sm:inline">Guitar Master</span>
        </Link>
        {LINKS.map((l) => {
          const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? 'page' : undefined}
              // On phones the logo is the way home, leaving room for the other links.
              className={`${l.href === '/' ? 'hidden sm:block' : ''} rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-4 ${active ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900'}`}
            >
              {l.label}
            </Link>
          );
        })}
        <div className="ml-auto flex shrink-0 items-center gap-3 text-sm">
          {mode === 'account' ? (
            <>
              <span className="hidden items-center gap-2 text-stone-600 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-800" aria-hidden>
                  {email?.[0]?.toUpperCase()}
                </span>
                {email}
              </span>
              <button
                type="button"
                className="rounded-full px-3 py-1.5 font-medium text-stone-600 hover:bg-stone-200/60 hover:text-stone-900"
                onClick={async () => { await authClient.signOut(); router.refresh(); }}
              >
                Sign out
              </button>
            </>
          ) : mode === 'guest' ? (
            <>
              <span className="hidden text-stone-500 lg:inline" title="Sign in to keep your progress across devices.">
                Guest — progress saved in this browser.
              </span>
              <Link
                className="rounded-full bg-stone-900 px-3 py-1.5 font-medium whitespace-nowrap text-white shadow-sm hover:bg-stone-700 sm:px-4"
                href={`/sign-in?next=${encodeURIComponent(pathname)}`}
              >
                Sign in
              </Link>
            </>
          ) : null}
        </div>
      </nav>
      {error && <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">{error}</p>}
    </header>
  );
}
