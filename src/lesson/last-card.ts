'use client';
import { z } from 'zod';
import { savedSetting } from '@/widgets/saved-setting';

/** The card each lesson was left on, by skill id, so coming back picks up in the same place. Kept in this browser. */
export const lastCards = savedSetting<Record<string, number>>('guitar-master:last-cards', z.record(z.string(), z.number().int().min(0)), {});
