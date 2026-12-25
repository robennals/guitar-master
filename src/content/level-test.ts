import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { z } from 'zod';

/** Something to do in a level's test. The app judges each one, so none of them can be passed by saying so. */
const testPart = z.discriminatedUnion('kind', [
  /** Play this tab with Listen on, at full speed, getting `pass` percent of its notes. */
  z.object({ kind: z.literal('tab'), title: z.string(), proves: z.string(), tex: z.string(), hand: z.string().optional(), pass: z.number().min(50).max(100).default(80) }),
  /** Change between two chords, with the app counting. */
  z.object({ kind: z.literal('changes'), title: z.string(), proves: z.string(), from: z.string(), to: z.string(), seconds: z.number().default(30), pass: z.number().int().positive() }),
  z.object({ kind: z.literal('ear'), title: z.string(), proves: z.string(), quiz: z.enum(['chord-quality', 'interval', 'chord-change']), options: z.array(z.string()).min(2), rounds: z.number().int().default(8), pass: z.number().int().positive() }),
  /** Questions about reading and theory; the right answer is written first, and shown in a different place. */
  z.object({ kind: z.literal('questions'), title: z.string(), proves: z.string(), pass: z.number().int().positive(), questions: z.array(z.object({ ask: z.string(), answers: z.array(z.string()).min(2) })).min(1) }),
]);
export type TestPart = z.infer<typeof testPart>;

const levelTests = z.object({ tests: z.array(z.array(testPart).min(2)) });

/** Each level's test, from content/level-tests.yaml: passing one shows someone can skip that level and those before it. */
export function loadLevelTests(dir: string = path.join(process.cwd(), 'content')): TestPart[][] {
  const file = path.join(dir, 'level-tests.yaml');
  // gray-matter reads YAML between --- lines.
  const { data } = matter(`---\ntests:\n${fs.readFileSync(file, 'utf8')}\n---`);
  const result = levelTests.safeParse(data);
  if (!result.success) throw new Error(`Invalid ${file}: ${result.error.message}`);
  return result.data.tests;
}
