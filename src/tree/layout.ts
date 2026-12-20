import dagre from '@dagrejs/dagre';

export const NODE_WIDTH = 190;
export const NODE_HEIGHT = 54;

/** Top-to-bottom positions for the skill graph: prerequisites above what they unlock. */
export function layoutTree(nodes: { id: string; requires: string[] }[]): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 24, ranksep: 70 });
  g.setDefaultEdgeLabel(() => ({}));
  const ids = new Set(nodes.map((n) => n.id));
  for (const n of nodes) g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  for (const n of nodes) for (const r of n.requires) if (ids.has(r)) g.setEdge(r, n.id);
  dagre.layout(g);
  return new Map(
    nodes.map((n) => {
      const p = g.node(n.id);
      return [n.id, { x: p.x - NODE_WIDTH / 2, y: p.y - NODE_HEIGHT / 2 }];
    }),
  );
}
