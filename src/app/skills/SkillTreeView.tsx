'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { useCatalog } from '@/components/CatalogProvider';
import { SkillGraph } from '@/components/SkillGraph';
import { SkillRow } from '@/components/SkillBits';
import { AREA_LABELS } from '@/content/types';
import { AREAS, DEPTHS, DEPTH_LABELS, type Depth } from '@/content/types';
import { useProgress } from '@/progress/ProgressProvider';
import type { SkillSummary } from '@/content/catalog';
import { pathToTarget, skillStates, type SkillState, type SongPart } from '@/tree/state';

function parseTarget(target: string | null): { songId: string; part: SongPart; partKey: string } | null {
  if (!target) return null;
  const [songId, partKey] = target.split(':');
  if (!songId || !partKey) return null;
  const part: SongPart = (DEPTHS as readonly string[]).includes(partKey) ? { depth: partKey as Depth } : { arrangement: partKey };
  return { songId, part, partKey };
}

export function SkillTreeView() {
  const { skills, songs, tree } = useCatalog();
  const { done } = useProgress();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = params.get('view') === 'list' ? 'list' : 'graph';
  const area = params.get('area');
  const target = parseTarget(params.get('target'));

  const states = useMemo(() => skillStates(tree, done), [tree, done]);
  const targetParam = params.get('target');
  const path = useMemo(() => {
    const t = parseTarget(targetParam);
    return t ? pathToTarget(tree, done, t.songId, t.part) : null;
  }, [tree, done, targetParam]);
  const shown = [...skills.values()].filter((s) => !area || s.area === area);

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

  const chip = (active: boolean) => `rounded-full border px-3 py-1.5 text-sm ${active ? 'border-amber-600 bg-amber-50' : 'border-stone-300 bg-white'}`;

  return (
    <div>
      {song && path && (
        <div className="mb-4 rounded-xl border border-violet-300 bg-violet-50 p-4">
          <p>
            Path to <strong>{song.title}</strong> — {partLabel}:{' '}
            {path.length === 0 ? 'you have every skill it needs!' : `${path.length} skill${path.length === 1 ? '' : 's'} to go.`}{' '}
            <button type="button" className="underline" onClick={() => setParam('target', null)}>Clear</button>
          </p>
          {path.length > 0 && (
            <ol className="mt-2 list-decimal pl-6 text-sm">
              {path.map((id) => (
                <li key={id}><Link className="underline" href={`/skills/${id}`}>{skills.get(id)?.title ?? id}</Link></li>
              ))}
            </ol>
          )}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" className={chip(view === 'graph')} onClick={() => setParam('view', null)}>Tree</button>
        <button type="button" className={chip(view === 'list')} onClick={() => setParam('view', 'list')}>List</button>
        <span className="mx-2 h-6 w-px bg-stone-300" />
        <button type="button" className={chip(!area)} onClick={() => setParam('area', null)}>All areas</button>
        {AREAS.map((a) => (
          <button key={a} type="button" className={chip(area === a)} onClick={() => setParam('area', a)}>{AREA_LABELS[a]}</button>
        ))}
      </div>
      {view === 'graph' ? (
        <SkillGraph skills={shown} states={states} highlight={path ? new Set(path) : undefined} />
      ) : (
        <SkillList skills={shown} states={states} />
      )}
    </div>
  );
}

function SkillList({ skills, states }: { skills: SkillSummary[]; states: Map<string, SkillState> }) {
  const levels = [...new Set(skills.map((s) => s.level))].sort((a, b) => a - b);
  return (
    <div className="space-y-8">
      {levels.map((level) => (
        <section key={level}>
          <h2 className="mb-2 text-xl font-semibold">Level {level}</h2>
          {AREAS.map((area) => {
            const inArea = skills.filter((s) => s.level === level && s.area === area);
            if (!inArea.length) return null;
            return (
              <div key={area} className="mb-3">
                <h3 className="px-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{AREA_LABELS[area]}</h3>
                <ul>{inArea.map((s) => <SkillRow key={s.id} skill={s} state={states.get(s.id) ?? 'locked'} />)}</ul>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
