import type { Content, SkillMeta } from '@/content/types';

/** The lesson that explains the notes under a chord chart. Charts leave them out until then. */
const TAUGHT_IN = 'why-major-and-minor-sound-different';

export function knowsChartNotes(content: Content, skill: SkillMeta): boolean {
  const lesson = content.skills.get(TAUGHT_IN);
  if (!lesson) throw new Error(`There is no "${TAUGHT_IN}" lesson to teach the notes on chord charts`);
  return skill.place >= lesson.place;
}
