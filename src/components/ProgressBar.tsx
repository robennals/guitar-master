/** A thin rounded bar showing done out of total. */
export function ProgressBar({ done, total, className = 'bg-amber-500', track = 'bg-stone-200' }: { done: number; total: number; className?: string; track?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full ${track}`} role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${className}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
