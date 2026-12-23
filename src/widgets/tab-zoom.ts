'use client';
import { z } from 'zod';
import { savedSetting } from './saved-setting';

export const ZOOM_RANGE = { min: 0.5, max: 2, step: 0.1 };

/** How much bigger or smaller than usual the learner likes tab on lesson cards. It suits the device, so it's kept in this browser. */
export const tabZoom = savedSetting<number>('guitar-master:tab-zoom', z.number().min(ZOOM_RANGE.min).max(ZOOM_RANGE.max), 1);
