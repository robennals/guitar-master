import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { ZodType } from 'zod';
import { courseSchema, skillFrontmatter, songFrontmatter } from './schema';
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

interface Course {
  levels: string[];
  places: Map<string, { level: number; place: number }>;
}

/** Reads course.yaml: the order of the lessons, and the level each one is in. */
function loadCourse(file: string): Course {
  // gray-matter reads YAML between --- lines.
  const { data } = matter(`---\nlevels:\n${fs.readFileSync(file, 'utf8')}\n---`);
  const result = courseSchema.safeParse(data);
  if (!result.success) throw new Error(`Invalid ${file}: ${result.error.message}`);
  const places: Course['places'] = new Map();
  result.data.levels.forEach(({ lessons }, level) => {
    for (const id of lessons) {
      if (places.has(id)) throw new Error(`"${id}" is in ${file} twice`);
      places.set(id, { level, place: places.size });
    }
  });
  return { levels: result.data.levels.map((l) => l.title), places };
}

/** Reads and checks every lesson and song file. Cached per directory in production only, so edits show up while developing. */
export function loadContent(dir: string = path.join(process.cwd(), 'content')): Content {
  const cached = process.env.NODE_ENV === 'production' ? cache.get(dir) : undefined;
  if (cached) return cached;

  const courseFile = path.join(dir, 'course.yaml');
  const course = loadCourse(courseFile);
  const skills = new Map<string, SkillMeta>();
  for (const file of mdxFiles(path.join(dir, 'skills'))) {
    const { data, body } = parseFile(file, skillFrontmatter);
    const place = course.places.get(data.id);
    if (!place) throw new Error(`"${data.id}" (${file}) isn't in ${courseFile}, which says when to learn it`);
    addUnique(skills, { ...data, ...place, filePath: file, body });
  }
  for (const id of course.places.keys()) if (!skills.has(id)) throw new Error(`${courseFile} lists "${id}", which has no lesson file`);

  const songs = new Map<string, SongMeta>();
  for (const file of mdxFiles(path.join(dir, 'songs'))) {
    const { data, body } = parseFile(file, songFrontmatter);
    addUnique(songs, { ...data, filePath: file, body });
  }

  const content = { levels: course.levels, skills, songs };
  cache.set(dir, content);
  return content;
}
