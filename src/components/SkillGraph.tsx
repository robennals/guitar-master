'use client';
import '@xyflow/react/dist/style.css';
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import type { SkillSummary } from '@/content/catalog';
import { layoutTree, NODE_HEIGHT, NODE_WIDTH } from '@/tree/layout';
import type { SkillState } from '@/tree/state';

const FILL: Record<SkillState, string> = { done: '#dcfce7', available: '#fef3c7', locked: '#f5f5f4' };
const BORDER: Record<SkillState, string> = { done: '#22c55e', available: '#d97706', locked: '#d6d3d1' };

interface Props {
  skills: SkillSummary[];
  states: Map<string, SkillState>;
  /** Skills on the path to the learner's chosen target, drawn thicker. */
  highlight?: Set<string>;
}

/** The skill tree as a zoomable graph; click a skill to open its lesson. */
export function SkillGraph({ skills, states, highlight }: Props) {
  const router = useRouter();
  const { nodes, edges } = useMemo(() => {
    const pos = layoutTree(skills);
    const ids = new Set(skills.map((s) => s.id));
    const nodes: Node[] = skills.map((s) => {
      const state = states.get(s.id) ?? 'locked';
      const lit = highlight?.has(s.id);
      return {
        id: s.id,
        position: pos.get(s.id)!,
        data: { label: s.title },
        style: {
          width: NODE_WIDTH,
          height: NODE_HEIGHT,
          background: FILL[state],
          border: `${lit ? 3 : 1.5}px ${s.outline ? 'dashed' : 'solid'} ${lit ? '#7c3aed' : BORDER[state]}`,
          borderRadius: 10,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: highlight && !lit ? 0.45 : 1,
        },
        connectable: false,
        draggable: false,
      };
    });
    const edges: Edge[] = skills.flatMap((s) =>
      s.requires.filter((r) => ids.has(r)).map((r) => ({
        id: `${r}->${s.id}`,
        source: r,
        target: s.id,
        style: { stroke: highlight?.has(s.id) && highlight?.has(r) ? '#7c3aed' : '#a8a29e' },
      })),
    );
    return { nodes, edges };
  }, [skills, states, highlight]);

  return (
    <div className="h-[75vh] rounded-xl border border-stone-200 bg-white">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        minZoom={0.1}
        nodesConnectable={false}
        onNodeClick={(_, n) => router.push(`/skills/${n.id}`)}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
