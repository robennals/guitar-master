'use client';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/** Room for content on a sideways sheet inside the page margins, in CSS pixels: A4's, which is shorter than US Letter's. */
const SHEET_HEIGHT = 710;

/** How much to shrink content of this height so it prints on one sheet. Never enlarges. */
export function sheetZoom(contentHeight: number): number {
  return Math.min(1, SHEET_HEIGHT / contentHeight);
}

/** One printed page. Content too tall for a sheet prints smaller, rather than running on to a second sheet. */
export function PrintSheet({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  // The height changes as the tab is drawn. Printing is measured too, but at the zoom already set, so ignore it.
  useEffect(() => {
    const element = content.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (!matchMedia('print').matches) setZoom(sheetZoom(element.offsetHeight));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      style={{ '--sheet-zoom': zoom } as CSSProperties}
      className="print-page mb-8 w-[62rem] rounded-xl border border-stone-300 bg-white p-8 print:m-0 print:w-auto print:rounded-none print:border-0 print:p-0"
    >
      <div ref={content}>{children}</div>
    </section>
  );
}
