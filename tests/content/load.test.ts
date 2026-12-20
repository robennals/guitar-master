import { describe, expect, test } from 'vitest';
import path from 'node:path';
import { loadContent } from '@/content/load';

const fixtures = path.resolve(__dirname, '../fixtures');

describe('loadContent', () => {
  test('loads skills with defaults', () => {
    const c = loadContent(path.join(fixtures, 'content'));
    const a = c.skills.get('a')!;
    expect(a.requires).toEqual([]);
    expect(a.outline).toBe(false);
    expect(a.videos).toEqual([]);
    expect(a.body).toContain('Body of **A**');
    expect(c.skills.get('b')!.requires).toEqual(['a']);
  });

  test('loads songs', () => {
    const s = loadContent(path.join(fixtures, 'content')).songs.get('s')!;
    expect(s.arrangements[0].id).toBe('basic');
    expect(s.depths.write).toEqual([]);
    expect(s.depths.understand).toEqual(['b']);
    expect(s.unlocksAfter).toEqual([]);
  });

  test('rejects bad frontmatter with file path in message', () => {
    expect(() => loadContent(path.join(fixtures, 'bad-missing-title'))).toThrow(/m\.mdx/);
  });

  test('rejects duplicate ids', () => {
    expect(() => loadContent(path.join(fixtures, 'bad-dup'))).toThrow(/x\/dup\.mdx[\s\S]*y\/dup\.mdx/);
  });
});
