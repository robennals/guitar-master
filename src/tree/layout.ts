import { AREAS } from '@/content/types';

export const NODE_WIDTH = 180;
export const NODE_HEIGHT = 50;
const GAP_X = 16;
const GAP_Y = 22;
const LEVEL_GAP = 46;
const COLUMN_GAP = 40;
export const HEADER_HEIGHT = 40;

export interface LayoutNode {
  id: string;
  requires: string[];
  level: number;
  area: string;
}

export interface TreeLayout {
  positions: Map<string, { x: number; y: number }>;
  /** One column per area that has skills, left to right. */
  columns: { area: string; x: number; width: number }[];
  /** Where each level's band starts. */
  levels: { level: number; y: number }[];
}

/**
 * A grid layout: one column per area, one band per level. Inside a level,
 * a skill sits below any same-level skills it needs; skills at the same
 * depth in the same column sit side by side.
 */
export function layoutTree(nodes: LayoutNode[]): TreeLayout {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depth = new Map<string, number>();
  const depthOf = (n: LayoutNode, seen = new Set<string>()): number => {
    const known = depth.get(n.id);
    if (known !== undefined) return known;
    if (seen.has(n.id)) return 0;
    seen.add(n.id);
    const sameLevel = n.requires.map((r) => byId.get(r)).filter((p): p is LayoutNode => !!p && p.level === n.level);
    const d = sameLevel.length ? 1 + Math.max(...sameLevel.map((p) => depthOf(p, seen))) : 0;
    depth.set(n.id, d);
    return d;
  };
  nodes.forEach((n) => depthOf(n));

  // Group into cells: (area, level, depth) → nodes, in input order.
  const groups = new Map<string, LayoutNode[]>();
  for (const n of nodes) {
    const key = `${n.area}|${n.level}|${depth.get(n.id)}`;
    groups.set(key, [...(groups.get(key) ?? []), n]);
  }

  const areas = [...AREAS, ...new Set(nodes.map((n) => n.area))].filter(
    (a, i, all) => all.indexOf(a) === i && nodes.some((n) => n.area === a),
  );
  const columns: TreeLayout['columns'] = [];
  let x = 0;
  for (const area of areas) {
    const widest = Math.max(...[...groups.entries()].filter(([k]) => k.startsWith(`${area}|`)).map(([, g]) => g.length));
    const width = widest * NODE_WIDTH + (widest - 1) * GAP_X;
    columns.push({ area, x, width });
    x += width + COLUMN_GAP;
  }

  const levelNumbers = [...new Set(nodes.map((n) => n.level))].sort((a, b) => a - b);
  const levels: TreeLayout['levels'] = [];
  let y = HEADER_HEIGHT;
  for (const level of levelNumbers) {
    levels.push({ level, y });
    const rows = 1 + Math.max(...nodes.filter((n) => n.level === level).map((n) => depth.get(n.id)!));
    y += rows * (NODE_HEIGHT + GAP_Y) + LEVEL_GAP;
  }

  const positions = new Map<string, { x: number; y: number }>();
  for (const [key, group] of groups) {
    const [area, level, d] = key.split('|');
    const col = columns.find((c) => c.area === area)!;
    const top = levels.find((l) => l.level === Number(level))!.y + Number(d) * (NODE_HEIGHT + GAP_Y);
    group.forEach((n, i) => positions.set(n.id, { x: col.x + i * (NODE_WIDTH + GAP_X), y: top }));
  }
  return { positions, columns, levels };
}
