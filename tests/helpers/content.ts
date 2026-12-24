import type { Content, SkillMeta, SongMeta } from '@/content/types';

/** The smallest lesson that's allowed. */
export const LESSON = '<Exercise title="Play">\n\nPlay it.\n\n</Exercise>\n\n<Done>\n\n- Play it\n\n</Done>';

/** Builds an in-memory Content from a compact description: { skillId: [prereqs] }. */
export function makeContent(
  skills: Record<string, string[]>,
  songs: Partial<SongMeta>[] = [],
  extra: Partial<Record<string, Partial<SkillMeta>>> = {},
): Content {
  const skillMap = new Map<string, SkillMeta>();
  for (const [id, requires] of Object.entries(skills)) {
    skillMap.set(id, {
      id, title: id, level: 0, area: 'foundations', summary: id, requires, newChords: [],
      outline: false, videos: [], filePath: `${id}.mdx`, body: LESSON, ...extra[id],
    });
  }
  const songMap = new Map<string, SongMeta>();
  for (const s of songs) {
    songMap.set(s.id!, {
      title: s.id!, artist: 'x', key: 'C', level: 1, unlocksAfter: [], outline: false,
      arrangements: [{ id: 'basic', title: 'Basic', requires: [], tabs: [] }],
      depths: { understand: [], improvise: [], write: [], byEar: [] },
      links: {}, filePath: `${s.id}.mdx`, body: 'x', ...s,
    } as SongMeta);
  }
  return { skills: skillMap, songs: songMap };
}
