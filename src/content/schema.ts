import { z } from 'zod';
import { AREAS, COLLECTIONS } from './types';

const ids = z.array(z.string()).default([]);
const link = z.object({ label: z.string(), url: z.string().url() });

export const skillFrontmatter = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  area: z.enum(AREAS),
  summary: z.string().min(1),
  requires: ids,
  tunes: z.array(z.string().min(1)).default([]),
  newChords: z.array(z.string().regex(/^[\dx-]+(\/[\dx-]+)?$/)).default([]),
  outline: z.boolean().default(false),
  videos: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),
});

/** content/course.yaml: the levels, and the lessons in each, in the order to learn them. */
export const courseSchema = z.object({
  levels: z.array(z.object({ title: z.string().min(1), lessons: z.array(z.string()).min(1) })),
});

const id = z.string().regex(/^[a-z0-9-]+$/);

const fullTab = z.object({
  setup: z.string().min(1),
  hand: z.string().optional(),
  speed: z.number().int().min(40).max(200).optional(),
  parts: z.array(z.object({ id, title: z.string().min(1), hand: z.string().optional(), tex: z.string().min(1), words: z.string().min(1).optional() })).min(1),
});

export const songFrontmatter = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  artist: z.string().min(1),
  key: z.string().min(1),
  level: z.number().int().min(0),
  unlocksAfter: ids,
  outline: z.boolean().default(false),
  arrangements: z
    .array(
      z
        .object({ id, title: z.string(), requires: ids, tabs: z.array(link).default([]), fullTab: fullTab.optional() })
        .refine((a) => a.tabs.length > 0 || a.fullTab, 'needs at least one tab, or a fullTab'),
    )
    .min(1),
  depths: z
    .object({ understand: ids, improvise: ids, write: ids, byEar: ids })
    .default({ understand: [], improvise: [], write: [], byEar: [] }),
  links: z.object({ recording: link.optional() }).default({}),
  publicDomain: z.object({ collection: z.enum(COLLECTIONS), origin: z.string().min(1) }).optional(),
});
