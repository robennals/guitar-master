'use client';
import { Repeat } from 'lucide-react';
import type { CursorPath } from './steady-cursor';

/**
 * Over the first bar drawn again after the last. When looping it's faded, to
 * read as what comes next; otherwise it's hidden, because the tab ends there.
 */
export function LoopPanel({ path, looping }: { path: CursorPath; looping: boolean }) {
  return (
    <div aria-hidden data-loop-preview={looping ? 'shown' : 'hidden'} className={`pointer-events-none absolute inset-y-0 z-10 ${looping ? 'bg-white/45' : 'bg-white'}`} style={{ left: path.endX + 4, width: path.previewWidth }}>
      {looping && (
        <span className="absolute top-0 left-1 flex items-center gap-1 text-xs font-medium whitespace-nowrap text-stone-600">
          <Repeat className="size-3" />
          Back to the start
        </span>
      )}
    </div>
  );
}
