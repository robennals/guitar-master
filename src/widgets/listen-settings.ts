'use client';
import { z } from 'zod';
import { savedSetting } from './saved-setting';

/**
 * What a sound check learned, and how strict the learner wants grading,
 * shared by every tab player and kept in this browser. It's kept per
 * browser rather than per account, because the microphone and the room
 * belong to the device.
 */
const SettingsSchema = z.object({
  strictness: z.enum(['relaxed', 'normal', 'strict']),
  /** How far the guitar as a whole is tuned from concert pitch, in cents. */
  tuningCents: z.number(),
  /** The room's background noise (RMS), or null if never measured. */
  noiseRms: z.number().nullable(),
  /** Whether a sound check has been done (or skipped), so it isn't offered again on every Listen. */
  checked: z.boolean(),
});
export type ListenSettings = z.infer<typeof SettingsSchema>;

const listenSettings = savedSetting<ListenSettings>('guitar-master:listen-settings', SettingsSchema, {
  strictness: 'normal',
  tuningCents: 0,
  noiseRms: null,
  checked: false,
});

export const getListenSettings = listenSettings.get;
export const useListenSettings = listenSettings.use;

export function updateListenSettings(change: Partial<ListenSettings>): void {
  listenSettings.set({ ...listenSettings.get(), ...change });
}
