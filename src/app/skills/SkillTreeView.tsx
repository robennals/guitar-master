'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { AreaIcon } from '@/components/areas';
import { useCatalog } from '@/components/CatalogProvider';
import { SearchBox } from '@/components/SearchBox';
import { SkillRow } from '@/components/SkillBits';
import { AREA_LABELS, AREAS, DEPTH_LABELS, isArea, isDepth } from '@/content/types';
import { matchesSearch } from '@/lib/search';
import { useProgress } from '@/progress/ProgressProvider';
import type { SkillSummary } from '@/content/catalog';
import { learningOrder, pathToTarget, skillStates, type SkillState, type SongPart } from '@/tree/state';

function parseTarget(target: string | null): { songId: string; part: SongPart; partKey: string } | null {
  if (!target) return null;
  const [songId, partKey] = target.split(':');
  if (!songId || !partKey) return null;
  const part: SongPart = isDepth(partKey) ? { depth: partKey } : { arrangement: partKey };
  return { songId, part, partKey };
}

export function SkillTreeView() {
  const { skills, songs, tree } = useCatalog();
  const { done } = useProgress();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const area = params.get('area');
  const target = parseTarget(params.get('target'));
  const [query, setQuery] = useState('');

  const states = useMemo(() => skillStates(tree, done), [tree, done]);
  const targetParam = params.get('target');
  const path = useMemo(() => {
    const t = parseTarget(targetParam);
    return t ? pathToTarget(tree, done, t.songId, t.part) : null;
  }, [tree, done, targetParam]);
  const order = useMemo(() => learningOrder([...skills.values()]), [skills]);
  const shown = order
    .map((id) => skills.get(id)!)
    .filter((s) => (!area || s.area === area) && matchesSearch(query, [s.title, s.summary, AREA_LABELS[s.area]]));

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next}`);
  };

  const song = target ? songs.get(target.songId) : undefined;
  const partLabel = target && song
    ? 'depth' in target.part
      ? DEPTH_LABELS[target.part.depth]
      : song.arrangements.find((a) => a.id === target.partKey)?.title
    : undefined;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-stone-900 text-white shadow-sm' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900 hover:ring-stone-300'}`;

  return (
    <div>
      {song && path && (
        <div className="mb-6 rounded-2xl border border-violet-200 bg-violet-50 p-5">
          <p className="text-violet-950">
            Path to <strong>{song.title}</strong> — {partLabel}:{' '}
            {path.length === 0 ? 'you have every skill it needs!' : `${path.length} skill${path.length === 1 ? '' : 's'} to go.`}{' '}
            <button type="button" className="ml-1 rounded-full px-2 py-0.5 text-sm font-medium text-violet-700 hover:bg-violet-100" onClick={() => setParam('target', null)}>Clear</button>
          </p>
          {path.length > 0 && (
            <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm marker:text-violet-400">
              {path.map((id) => (
                <li key={id}><Link className="font-medium text-violet-900 hover:underline" href={`/skills/${id}`}>{skills.get(id)?.title ?? id}</Link></li>
              ))}
            </ol>
          )}
        </div>
      )}
      <div className="mb-4">
        <SearchBox value={query} onChange={setQuery} label="Search skills" />
      </div>
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <button type="button" className={chip(!area)} onClick={() => setParam('area', null)}>All areas</button>
        {AREAS.map((a) => (
          <button key={a} type="button" className={chip(area === a)} onClick={() => setParam('area', a)}>
            <AreaIcon area={a} className="h-4 w-4" />{AREA_LABELS[a]}
          </button>
        ))}
      </div>
      {shown.length === 0 && query.trim() && (
        <p className="text-stone-500">
          No skills match “{query.trim()}”{area && isArea(area) ? ` in ${AREA_LABELS[area]}` : ''}.
        </p>
      )}
      <SkillList skills={shown} states={states} />
    </div>
  );
}

/** Skills under a heading per level, already in learning order. */
function SkillList({ skills, states }: { skills: SkillSummary[]; states: Map<string, SkillState> }) {
  const { levels: titles } = useCatalog();
  const levels = [...new Set(skills.map((s) => s.level))];
  return (
    <div className="space-y-10">
      {levels.map((level) => {
        const inLevel = skills.filter((s) => s.level === level);
        const doneInLevel = inLevel.filter((s) => states.get(s.id) === 'done').length;
        return (
        <section key={level}>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Level {level}: {titles[level]}</h2>
            <span className="flex items-baseline gap-4 text-sm">
              {doneInLevel < inLevel.length && <Link href={`/levels/${level}/test`} className="font-medium whitespace-nowrap text-stone-700 underline decoration-stone-300 underline-offset-2 hover:decoration-stone-500">Skip this level</Link>}
              <span className="tabular-nums text-stone-500">{doneInLevel} of {inLevel.length} done</span>
            </span>
          </div>
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            {inLevel.map((s) => (
              <SkillRow key={s.id} skill={s} state={states.get(s.id) ?? 'locked'} showArea />
            ))}
          </ul>
        </section>
        );
      })}
    </div>
  );
}
