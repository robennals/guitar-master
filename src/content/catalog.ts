import type { Arrangement, Content, SkillMeta, SongMeta } from './types';

/** What client pages need about a skill or song: everything except the lesson text, full tabs and file path. */
export type SkillSummary = Omit<SkillMeta, 'body' | 'filePath'>;
export type ArrangementSummary = Omit<Arrangement, 'fullTab'>;
export type SongSummary = Omit<SongMeta, 'body' | 'filePath' | 'arrangements'> & { arrangements: ArrangementSummary[] };

export interface Catalog {
  /** What each level is called, from level 0. */
  levels: string[];
  skills: SkillSummary[];
  songs: SongSummary[];
}

export function buildCatalog(c: Content): Catalog {
  return {
    levels: c.levels,
    skills: [...c.skills.values()].map(({ body: _b, filePath: _f, ...s }) => s),
    songs: [...c.songs.values()].map(({ body: _b, filePath: _f, arrangements, ...s }) => ({
      ...s,
      arrangements: arrangements.map(({ fullTab: _t, ...a }) => a),
    })),
  };
}
