import { describe, expect, test } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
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
    expect(s.arrangements[0].tabs).toEqual([{ label: 'Ultimate Guitar', url: 'https://example.com' }]);
    expect(s.depths.write).toEqual([]);
    expect(s.depths.understand).toEqual(['b']);
    expect(s.unlocksAfter).toEqual([]);
  });

  test('rejects bad frontmatter with file path in message', () => {
    expect(() => loadContent(path.join(fixtures, 'bad-missing-title'))).toThrow(/m\.mdx/);
  });

  test('rejects an arrangement with no tab to read', () => {
    expect(() => loadContent(path.join(fixtures, 'bad-no-tabs'))).toThrow(/n\.mdx/);
  });

  test('rejects duplicate ids', () => {
    expect(() => loadContent(path.join(fixtures, 'bad-dup'))).toThrow(/x\/dup\.mdx[\s\S]*y\/dup\.mdx/);
  });
});

test('outside production, edits to lesson files show up without a restart', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gm-content-'));
  fs.mkdirSync(path.join(dir, 'skills'));
  const file = path.join(dir, 'skills', 'x.mdx');
  const write = (summary: string) =>
    fs.writeFileSync(file, `---\nid: x\ntitle: X\nlevel: 0\narea: foundations\nsummary: ${summary}\n---\nBody`);
  write('first');
  expect(loadContent(dir).skills.get('x')!.summary).toBe('first');
  write('second');
  expect(loadContent(dir).skills.get('x')!.summary).toBe('second');
});
