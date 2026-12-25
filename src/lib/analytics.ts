'use client';

type Props = Record<string, string | number>;

declare global {
  interface Window {
    /** The analytics script from the root layout. Missing until it loads, or if it's blocked. */
    ennals?: { track(name: string, props?: Props): void };
  }
}

/**
 * Counts something that happened. Our analytics drops any event or prop not declared for this
 * site in its config (docs/audio-faults.md). Send short codes only: never what someone typed, or who they are.
 */
export function track(name: string, props: Props): void {
  window.ennals?.track(name, props);
}
