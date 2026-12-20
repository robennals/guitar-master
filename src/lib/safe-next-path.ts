const PLACEHOLDER_ORIGIN = 'http://same-site.invalid';

/** Where to send the learner after sign-in: only paths on this site, otherwise home. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/')) return '/';
  // Resolve it the way the browser will, so tricks like '/\t/evil.example' (which browsers read as '//evil.example') can't leave the site.
  const url = new URL(next, PLACEHOLDER_ORIGIN);
  if (url.origin !== PLACEHOLDER_ORIGIN) return '/';
  return url.pathname + url.search + url.hash;
}
