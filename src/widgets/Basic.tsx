/** An embedded YouTube video from a good teacher. */
export function YouTube({ id, title }: { id: string; title: string }) {
  return (
    <figure className="my-6">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-stone-200">
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
      <figcaption className="mt-1 text-sm text-stone-600">{title}</figcaption>
    </figure>
  );
}

const CALLOUT_STYLES = {
  tip: { label: 'Tip', className: 'border-sky-300 bg-sky-50' },
  why: { label: 'Why this matters', className: 'border-amber-300 bg-amber-50' },
  warning: { label: 'Watch out', className: 'border-red-300 bg-red-50' },
  check: { label: "You're done when…", className: 'border-green-300 bg-green-50' },
} as const;

export function Callout({ kind = 'tip', children }: { kind?: keyof typeof CALLOUT_STYLES; children: React.ReactNode }) {
  const style = CALLOUT_STYLES[kind];
  return (
    <aside className={`my-6 rounded-xl border p-4 ${style.className}`}>
      <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-stone-700">{style.label}</p>
      <div className="[&>p]:my-1">{children}</div>
    </aside>
  );
}
