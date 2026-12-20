'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

/** How long to wait for tab before letting the learner print anyway. */
const GIVE_UP_AFTER_MS = 15_000;

/**
 * Whether the page is ready to print, given how many tab exercises are still
 * being drawn (-1 before the first count) and how long we've waited.
 */
export function printReadiness(stillDrawing: number, waitedMs: number): 'drawing' | 'ready' | 'gave-up' {
  if (stillDrawing === 0) return 'ready';
  return waitedMs >= GIVE_UP_AFTER_MS ? 'gave-up' : 'drawing';
}

/** Counts tab exercises still being drawn, so printing waits until the page is complete. */
function useTabsStillDrawing(): number {
  const [left, setLeft] = useState(-1);
  useEffect(() => {
    const count = () => setLeft(document.querySelectorAll('[data-print-tab]:not([data-rendered])').length);
    count();
    const observer = new MutationObserver(count);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-rendered'] });
    return () => observer.disconnect();
  }, []);
  return left;
}

/** The on-screen bar above a printable lesson; it doesn't print. */
export function PrintToolbar({ lessonHref }: { lessonHref: string }) {
  const left = useTabsStillDrawing();
  const [waitedLong, setWaitedLong] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaitedLong(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  const state = printReadiness(left, waitedLong ? GIVE_UP_AFTER_MS : 0);
  const ready = state !== 'drawing';
  return (
    <div className="mb-8 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 print:hidden">
      <button
        type="button"
        className="min-h-11 rounded-md bg-amber-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
        disabled={!ready}
        onClick={() => window.print()}
      >
        Print / Save as PDF
      </button>
      <span className="text-sm text-stone-600">
        {state === 'ready' && 'Choose “Save as PDF” as the printer to keep a copy.'}
        {state === 'drawing' && 'Drawing the tab…'}
        {state === 'gave-up' && 'Some tab is still drawing and may be missing from the printout.'}
      </span>
      <Link href={lessonHref} className="ml-auto text-sm underline">Back to lesson</Link>
    </div>
  );
}
