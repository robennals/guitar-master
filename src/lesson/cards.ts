import type { Root, RootContent } from 'mdast';
import type { MdxJsxAttribute, MdxJsxFlowElement } from 'mdast-util-mdx-jsx';
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/**
 * A lesson is a run of cards, each filling the screen, written in MDX as
 * `<Explain>` and `<Exercise>` blocks and ending with a `<Done>` checklist.
 * Every piece here is MDX source, for `renderMdx`. docs/content-guide.md says how to write them.
 */
export interface Lesson {
  cards: LessonCard[];
  /** The "you're done when" list. */
  done: string;
}

export type LessonCard = ExplainCard | ExerciseCard;

export interface ExplainCard {
  kind: 'explain';
  title: string;
  text: string;
  /** Widgets and tables, shown beside the text; '' for none. */
  visual: string;
}

export interface ExerciseCard {
  kind: 'exercise';
  title: string;
  /** What to do, in a line above the exercise. */
  text: string;
  /** What fills the screen: tab, a quiz, a list of steps… '' if there's nothing to look at. */
  stage: string;
  /** Chord diagrams to glance at while playing tab. */
  chords: string;
  /** Extra help behind the More button. */
  notes: { title: string; source: string }[];
}

/** The blocks a lesson is made of. They aren't widgets: `readLesson` takes them apart. */
export const LESSON_TAGS = ['Explain', 'Exercise', 'More', 'Done'] as const;

function parse(body: string): Root {
  // Same syntax as the renderer (src/lib/mdx.tsx), so tables etc. are read the same way.
  return unified().use(remarkParse).use(remarkMdx).use(remarkGfm).parse(body);
}

function isJsx(node: RootContent): node is MdxJsxFlowElement {
  return node.type === 'mdxJsxFlowElement';
}

function isTag(node: RootContent, ...names: string[]): boolean {
  return isJsx(node) && node.name !== null && names.includes(node.name);
}

function titleOf(node: MdxJsxFlowElement): string {
  const found = node.attributes.find((a): a is MdxJsxAttribute => a.type === 'mdxJsxAttribute' && a.name === 'title');
  if (typeof found?.value !== 'string') throw new Error(`<${node.name}> on line ${node.position?.start.line} needs a title="…"`);
  return found.value;
}

/** Splits a lesson body into its cards. Throws a readable error if it isn't made of cards. */
export function readLesson(body: string): Lesson {
  const source = (nodes: RootContent[]) =>
    nodes
      .map((node) => {
        const [start, end] = [node.position?.start.offset, node.position?.end.offset];
        if (start === undefined || end === undefined) throw new Error(`Lesson node "${node.type}" has no source position`);
        return body.slice(start, end);
      })
      .join('\n\n');

  const cards: LessonCard[] = [];
  let done: string | null = null;
  for (const node of parse(body).children) {
    if (done !== null) throw new Error('<Done> must come last');
    if (!isJsx(node) || !['Explain', 'Exercise', 'Done'].includes(node.name ?? '')) {
      throw new Error(`Line ${node.position?.start.line}: everything in a lesson goes inside <Explain>, <Exercise> or <Done>`);
    }
    if (node.name === 'Explain') {
      const visual: RootContent[] = node.children.filter((n) => isJsx(n) || n.type === 'table');
      cards.push({ kind: 'explain', title: titleOf(node), text: source(node.children.filter((n) => !visual.includes(n))), visual: source(visual) });
    } else if (node.name === 'Exercise') {
      const notes = node.children.filter(isJsx).filter((n) => n.name === 'More');
      const text: RootContent[] = node.children.filter((n) => n.type === 'paragraph');
      const rest = node.children.filter((n) => !isTag(n, 'More') && !text.includes(n));
      const chords = rest.some((n) => isTag(n, 'TabPlayer')) ? rest.filter((n) => isTag(n, 'ChordDiagram', 'ChordRow')) : [];
      cards.push({
        kind: 'exercise',
        title: titleOf(node),
        text: source(text),
        stage: source(rest.filter((n) => !chords.includes(n))),
        chords: source(chords),
        notes: notes.map((n) => ({ title: titleOf(n), source: source(n.children) })),
      });
    } else {
      done = source(node.children);
    }
  }
  if (done === null) throw new Error('A lesson ends with <Done>');
  return { cards, done };
}

/** The most words that fit on one screen without scrolling, down to a phone on its side. */
export const WORD_LIMITS = { explain: 60, exercise: 40, note: 45, done: 90 };
const MAX_NOTES = 3;
const MAX_TITLE_LENGTH = 40;

/** How many words the learner reads: link addresses and Markdown marks don't count. */
export function countWords(source: string): number {
  return source
    .replace(/<[^>]*>/g, ' ')
    .replace(/\]\([^)]*\)/g, ' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Ways a lesson breaks the format: cards too long for a screen, or with more than one thing to play. */
export function lessonProblems(lesson: Lesson): string[] {
  const problems: string[] = [];
  const checkWords = (where: string, source: string, limit: number) => {
    const words = countWords(source);
    if (words > limit) problems.push(`${where} has ${words} words; the most is ${limit}`);
  };
  const seen = new Set<string>();
  for (const card of lesson.cards) {
    const where = `"${card.title}"`;
    if (seen.has(card.title)) problems.push(`Two cards are called ${where}`);
    seen.add(card.title);
    if (card.title.length > MAX_TITLE_LENGTH) problems.push(`${where} is a longer title than ${MAX_TITLE_LENGTH} characters`);
    checkWords(where, card.text, WORD_LIMITS[card.kind]);
    if (!card.text) problems.push(`${where} has no text`);
    const played = (card.kind === 'explain' ? card.visual : card.stage).match(/<(TabPlayer|EarQuiz|ChangeTimer|CleanStrums|PlayAlong|MicSetup|Tuner|YouTube)\b/g) ?? [];
    if (card.kind === 'exercise' && /<TabPlayer\b/.test(card.stage) && !/^<TabPlayer\b[^<]*\/>$/.test(card.stage)) problems.push(`${where} has something besides chord diagrams sharing the screen with its tab`);
    if (played.length > 1) problems.push(`${where} has ${played.length} things to play; give each its own card`);
    if (card.kind === 'explain') continue;
    if (card.notes.length > MAX_NOTES) problems.push(`${where} has ${card.notes.length} <More> notes; the most is ${MAX_NOTES}`);
    for (const note of card.notes) checkWords(`${where}, "${note.title}",`, note.source, WORD_LIMITS.note);
  }
  if (!lesson.cards.some((c) => c.kind === 'exercise')) problems.push('There are no exercises');
  checkWords('<Done>', lesson.done, WORD_LIMITS.done);
  return problems;
}
