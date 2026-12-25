'use client';

/** The props of our analytics' built-in `error` event. */
interface ErrorProps {
  /** The part of the app, such as `audio`. */
  area: string;
  code: string;
  where?: string;
  detail?: string;
  state?: string;
  count?: number;
}

declare global {
  interface Window {
    /** The analytics script from the root layout. Missing until it loads, or if it's blocked. */
    ennals?: { track(name: 'error', props: ErrorProps): void };
  }
}

/**
 * Records that something went wrong, in any part of the app. Send short codes only: never an
 * error's message, what someone typed, or who they are.
 */
export function trackError(error: ErrorProps): void {
  window.ennals?.track('error', error);
}
