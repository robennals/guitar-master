export const AREAS = ['foundations', 'chords', 'rhythm', 'technique', 'lead', 'ear', 'theory', 'creativity'] as const;
export type Area = (typeof AREAS)[number];
export function isArea(value: string): value is Area {
  return AREAS.some((a) => a === value);
}

export const AREA_LABELS: Record<Area, string> = {
  foundations: 'Foundations', chords: 'Chords', rhythm: 'Rhythm', technique: 'Technique',
  lead: 'Lead', ear: 'Ear', theory: 'Theory', creativity: 'Creativity',
};

/** The ways of knowing a song beyond playing it (playing is covered by arrangements). */
export const DEPTHS = ['understand', 'improvise', 'write', 'byEar'] as const;
export type Depth = (typeof DEPTHS)[number];
export function isDepth(value: string): value is Depth {
  return DEPTHS.some((d) => d === value);
}

export const DEPTH_LABELS: Record<Depth, string> = {
  understand: 'Understand it',
  improvise: 'Improvise over it',
  write: 'Write like it',
  byEar: 'Play it by ear',
};

export interface Link {
  label: string;
  url: string;
}

export interface Video {
  title: string;
  url: string;
}

export interface SkillMeta {
  id: string;
  title: string;
  /** From content/course.yaml: 0 is where beginners start. */
  level: number;
  /** Where the lesson comes in the whole course, from 0. */
  place: number;
  area: Area;
  summary: string;
  requires: string[];
  /** The real tunes it has the learner play, for the lists of lessons: "Ode to Joy". */
  tunes: string[];
  /** Chord shapes this lesson teaches, as "frets/fingers": "022000/023000". Lessons after it can use them. */
  newChords: string[];
  /** In the tree, but the lesson isn't written yet. */
  outline: boolean;
  videos: Video[];
  filePath: string;
  /** Raw MDX lesson body; '' for outline skills. */
  body: string;
}

/** One way of playing a song, e.g. "strummed with simple chords". */
export interface Arrangement {
  id: string;
  title: string;
  requires: string[];
  /** Full tabs for this way of playing, needing only the skills in `requires`. At least one. */
  tabs: Link[];
}

export interface SongMeta {
  id: string;
  title: string;
  artist: string;
  key: string;
  level: number;
  unlocksAfter: string[];
  /** Easiest first; always at least one. */
  arrangements: Arrangement[];
  depths: Record<Depth, string[]>;
  links: { recording?: Link };
  outline: boolean;
  filePath: string;
  body: string;
}

export interface Content {
  /** What each level is called, from level 0. */
  levels: string[];
  skills: Map<string, SkillMeta>;
  songs: Map<string, SongMeta>;
}
