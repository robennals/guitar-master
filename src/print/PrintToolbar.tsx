'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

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
  const ready = left === 0;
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
        {ready ? 'Choose “Save as PDF” as the printer to keep a copy.' : 'Drawing the tab…'}
      </span>
      <Link href={lessonHref} className="ml-auto text-sm underline">Back to lesson</Link>
    </div>
  );
}
