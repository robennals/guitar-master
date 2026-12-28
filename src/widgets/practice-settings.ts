'use client';
import { z } from 'zod';
import { savedSetting } from './saved-setting';

/** How the learner likes to practise, for every tab player on the site. Null until they've chosen, which leaves it to the exercise. */
const SettingsSchema = z.object({
  /** An exercise says whether it loops. */
  loop: z.boolean().nullable(),
  /** Clicks only while listening, when the tab makes no sound of its own to keep time by. */
  metronome: z.boolean().nullable(),
  countIn: z.boolean(),
  listen: z.boolean(),
});
export type PracticeSettings = z.infer<typeof SettingsSchema>;

export const practiceSettings = savedSetting<PracticeSettings>('guitar-master:practice-settings', SettingsSchema, {
  loop: null,
  metronome: null,
  countIn: true,
  listen: false,
});

export function updatePracticeSettings(change: Partial<PracticeSettings>): void {
  practiceSettings.set({ ...practiceSettings.get(), ...change });
}
