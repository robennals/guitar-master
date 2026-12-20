import type { Content, SkillMeta, SongMeta } from './types';

/** What client pages need about a skill or song: everything except the lesson text and file path. */
export type SkillSummary = Omit<SkillMeta, 'body' | 'filePath'>;
export type SongSummary = Omit<SongMeta, 'body' | 'filePath'>;

export interface Catalog {
  skills: SkillSummary[];
  songs: SongSummary[];
}

export function buildCatalog(c: Content): Catalog {
  return {
    skills: [...c.skills.values()].map(({ body: _b, filePath: _f, ...s }) => s),
    songs: [...c.songs.values()].map(({ body: _b, filePath: _f, ...s }) => s),
  };
}
