import type { Heading, Root, RootContent } from 'mdast';
import type { MdxJsxAttribute, MdxJsxFlowElement } from 'mdast-util-mdx-jsx';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/** Widgets that belong on a music stand: things you read while playing. */
const PRACTICE_WIDGETS = new Set(['TabPlayer', 'ChordRow', 'ChordDiagram', 'StrumPattern', 'Fretboard']);

/** A paragraph right before an exercise is carried onto the sheet if it's this short: an instruction, not an explanation. */
const MAX_INSTRUCTION_LENGTH = 280;

export interface AppItem {
  kind: 'listen' | 'ear' | 'timer' | 'video';
  label: string;
}

/**
 * How a widget that only works in the app is described on paper, or null if it prints fine.
 * Used both for the "Use the app for" box and for the note left where the widget was.
 */
export function describeAppItem(widget: string, props: Record<string, unknown>): AppItem | null {
  const text = (key: string) => (typeof props[key] === 'string' ? props[key] : undefined);
  switch (widget) {
    case 'TabPlayer':
      return { kind: 'listen', label: text('title') ?? 'Listen and play along' };
    case 'EarQuiz':
      return { kind: 'ear', label: 'Ear quiz' };
    case 'ChangeTimer':
      return { kind: 'timer', label: `Chord-change timer: ${text('from')} → ${text('to')}` };
    case 'YouTube':
      return { kind: 'video', label: text('title') ?? 'Video' };
    default:
      return null;
  }
}

function parse(body: string): Root {
  return unified().use(remarkParse).use(remarkMdx).parse(body);
}

function isJsx(node: RootContent): node is MdxJsxFlowElement {
  return node.type === 'mdxJsxFlowElement';
}

function attr(node: MdxJsxFlowElement, name: string): string | undefined {
  const found = node.attributes.find((a): a is MdxJsxAttribute => a.type === 'mdxJsxAttribute' && a.name === name);
  return typeof found?.value === 'string' ? found.value : undefined;
}

/** An ear-training exercise whose tab is the answer, so it mustn't be seen on paper. */
function isListenOnly(node: MdxJsxFlowElement): boolean {
  // Written as a bare attribute (<TabPlayer listenOnly … />), which has no value.
  return node.attributes.some((a) => a.type === 'mdxJsxAttribute' && a.name === 'listenOnly' && a.value === null);
}

function sourceOf(body: string, node: RootContent): string {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) throw new Error(`Lesson node "${node.type}" has no source position`);
  return body.slice(start, end);
}

/**
 * The MDX for a lesson's practice sheet: its own `<PracticeSheet>` block if it
 * has one; otherwise every top-level tab, chord, strum and fretboard widget
 * under the heading it sat under (with the short instruction just before it,
 * if there is one), after the "You're done when…" checklist.
 */
export function practiceSheetSource(body: string): string {
  const root = parse(body);
  const custom = root.children.find((n) => isJsx(n) && n.name === 'PracticeSheet');
  if (custom && isJsx(custom)) {
    return custom.children.map((n) => sourceOf(body, n)).join('\n\n');
  }

  const parts: string[] = [];
  // Headings seen since the last collected item; only those leading to an item are kept.
  let pendingHeadings: Heading[] = [];
  let checklist: string | undefined;
  root.children.forEach((node, i) => {
    const before = root.children[i - 1];
    if (node.type === 'heading') {
      pendingHeadings = [...pendingHeadings.filter((h) => h.depth < node.depth), node];
    } else if (isJsx(node) && node.name && PRACTICE_WIDGETS.has(node.name) && !isListenOnly(node)) {
      const instruction = before?.type === 'paragraph' ? sourceOf(body, before) : undefined;
      parts.push(...pendingHeadings.map((h) => sourceOf(body, h)));
      if (instruction && instruction.length <= MAX_INSTRUCTION_LENGTH) parts.push(instruction);
      parts.push(sourceOf(body, node));
      pendingHeadings = [];
    } else if (isJsx(node) && node.name === 'Callout' && attr(node, 'kind') === 'check') {
      checklist = sourceOf(body, node);
    }
  });
  // The goal goes first: on a music stand you want to know what "done" looks like before you start.
  return (checklist ? [checklist, ...parts] : parts).join('\n\n');
}

/** The parts of a lesson that only work in the app, for the printout's "Use the app for" box. */
export function appOnlyItems(body: string): AppItem[] {
  const items: AppItem[] = [];
  const visit = (nodes: RootContent[]) => {
    for (const node of nodes) {
      if (isJsx(node) && node.name) {
        const props = Object.fromEntries(['title', 'from', 'to'].map((k) => [k, attr(node, k)]));
        const item = describeAppItem(node.name, props);
        if (item) items.push(item);
      }
      if ('children' in node) visit(node.children);
    }
  };
  visit(parse(body).children);
  return items;
}
