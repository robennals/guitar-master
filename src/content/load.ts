import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { ZodType } from 'zod';
import { skillFrontmatter, songFrontmatter } from './schema';
import type { Content, SkillMeta, SongMeta } from './types';

const cache = new Map<string, Content>();

function mdxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.mdx'))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

function parseFile<T>(file: string, schema: ZodType<T>): { data: T; body: string } {
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
    throw new Error(`Invalid frontmatter in ${file}: ${issues}`);
  }
  return { data: result.data, body: content.trim() };
}

function addUnique<T extends { id: string; filePath: string }>(map: Map<string, T>, item: T) {
  const existing = map.get(item.id);
  if (existing) throw new Error(`Duplicate id "${item.id}" in ${existing.filePath} and ${item.filePath}`);
  map.set(item.id, item);
}

/** Reads and checks every lesson and song file. Cached per directory in production only, so edits show up while developing. */
export function loadContent(dir: string = path.join(process.cwd(), 'content')): Content {
  const cached = process.env.NODE_ENV === 'production' ? cache.get(dir) : undefined;
  if (cached) return cached;

  const skills = new Map<string, SkillMeta>();
  for (const file of mdxFiles(path.join(dir, 'skills'))) {
    const { data, body } = parseFile(file, skillFrontmatter);
    addUnique(skills, { ...data, filePath: file, body });
  }

  const songs = new Map<string, SongMeta>();
  for (const file of mdxFiles(path.join(dir, 'songs'))) {
    const { data, body } = parseFile(file, songFrontmatter);
    addUnique(songs, { ...data, filePath: file, body });
  }

  const content = { skills, songs };
  cache.set(dir, content);
  return content;
}
