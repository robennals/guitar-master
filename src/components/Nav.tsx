'use client';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/auth/client';
import { useProgress } from '@/progress/ProgressProvider';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/skills', label: 'Skills' },
  { href: '/songs', label: 'Songs' },
  { href: '/chords', label: 'Chords' },
  { href: '/progressions', label: 'Progressions' },
];

const GUEST_NOTE = 'Guest — progress saved in this browser.';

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

function isActive(href: string, pathname: string): boolean {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

/** The top bar. Below `md`, where the links don't all fit, they move into a menu. */
export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, email, error } = useProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const signOut = async () => {
    setMenuOpen(false);
    await authClient.signOut();
    router.refresh();
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && !headerRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  // A lesson fills the screen and has its own way out.
  if (/^\/(skills\/[^/]+|levels\/\d+\/test)$/.test(pathname)) return error ? <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">{error}</p> : null;

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-stone-200/70 bg-[#faf8f5]/80 backdrop-blur-md print:hidden">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        <Link href="/" onClick={() => setMenuOpen(false)} className="flex shrink-0 items-center gap-2 md:mr-4">
          <LogoMark />
          <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap max-[359px]:sr-only">Guitar Master</span>
        </Link>
        <div className="hidden items-center gap-1 md:flex lg:gap-2">
          {LINKS.map((l) => {
            const active = isActive(l.href, pathname);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors lg:px-4 ${active ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200/60 hover:text-stone-900'}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <div className="ml-auto flex min-w-0 items-center gap-3 text-sm">
          {mode === 'account' ? (
            <>
              <span className="hidden min-w-0 items-center gap-2 text-stone-600 lg:flex">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-800" aria-hidden>
                  {email?.[0]?.toUpperCase()}
                </span>
                <span className="truncate" title={email ?? undefined}>{email}</span>
              </span>
              <button
                type="button"
                className="hidden shrink-0 rounded-full px-3 py-1.5 font-medium text-stone-600 hover:bg-stone-200/60 hover:text-stone-900 md:block"
                onClick={signOut}
              >
                Sign out
              </button>
            </>
          ) : mode === 'guest' ? (
            <>
              <span className="hidden text-stone-500 xl:inline" title="Sign in to keep your progress across devices.">
                {GUEST_NOTE}
              </span>
              <Link
                className="shrink-0 rounded-full bg-stone-900 px-4 py-1.5 font-medium whitespace-nowrap text-white shadow-sm hover:bg-stone-700"
                href={`/sign-in?next=${encodeURIComponent(pathname)}`}
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            </>
          ) : null}
          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="nav-menu"
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-stone-700 hover:bg-stone-200/60 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </nav>
      <div id="nav-menu" hidden={!menuOpen} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-stone-200 bg-[#faf8f5] p-3 shadow-lg md:hidden">
        <ul className="space-y-1">
          {LINKS.map((l) => {
            const active = isActive(l.href, pathname);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`block rounded-xl px-4 py-3 font-medium ${active ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-200/60'}`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
        {mode === 'guest' && <p className="mt-2 border-t border-stone-200 px-4 pt-3 pb-1 text-sm text-stone-500">{GUEST_NOTE}</p>}
        {mode === 'account' && (
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone-200 pt-2 pl-4 text-sm text-stone-600">
            <span className="truncate">{email}</span>
            <button type="button" className="min-h-11 shrink-0 rounded-full px-4 font-medium hover:bg-stone-200/60 hover:text-stone-900" onClick={signOut}>Sign out</button>
          </div>
        )}
      </div>
      {error && <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-800">{error}</p>}
    </header>
  );
}
