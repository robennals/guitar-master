'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { checkTex } from '@/music/tex';
import { createApi } from '@/widgets/alphatab';

interface Props {
  tex: string;
  title?: string;
  /** Drawing size; the practice sheet draws tab larger than the explanation. */
  scale?: number;
  /** Also draw standard notation above the tab. */
  notation?: boolean;
}

/**
 * Tab drawn for paper: everything at once (not when scrolled into view), with
 * no player. Sets data-rendered once drawn, so the print button knows it's ready.
 */
export function PrintTab({ tex, title, scale = 0.9, notation = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const texError = useMemo(() => checkTex(tex), [tex]);
  const error = texError ?? loadError;

  useEffect(() => {
    if (error || !host.current) return;
    let cancelled = false;
    const surface = document.createElement('div');
    host.current.appendChild(surface);
    let destroy = () => {};
    createApi(surface, { showTab: false, playable: false, scale, notation }).then(
      (api) => {
        if (cancelled) return api.destroy();
        destroy = () => api.destroy();
        api.error.on((e) => setLoadError(e.message));
        api.postRenderFinished.on(() => setRendered(true));
        api.tex(tex);
      },
      (e: unknown) => {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      },
    );
    return () => {
      cancelled = true;
      destroy();
      surface.remove();
    };
  }, [tex, scale, notation, error]);

  return (
    // An error counts as "rendered": the page shouldn't wait forever, and the message prints instead.
    <figure data-print-tab data-rendered={rendered || error ? '' : undefined} className="print-tab my-4 break-inside-avoid">
      {title && <figcaption className="mb-1 font-semibold">{title}</figcaption>}
      {error ? <p className="text-sm text-red-800">This exercise couldn&apos;t be drawn: {error}</p> : <div ref={host} />}
    </figure>
  );
}

