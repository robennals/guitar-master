'use client';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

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

const KEY = 'guitar-master:listen-settings';
const DEFAULTS: ListenSettings = { strictness: 'normal', tuningCents: 0, noiseRms: null, checked: false };

let current: ListenSettings | null = null;
const listeners = new Set<() => void>();

function load(): ListenSettings {
  try {
    const parsed = SettingsSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    return parsed.success ? parsed.data : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export function getListenSettings(): ListenSettings {
  current ??= load();
  return current;
}

export function updateListenSettings(change: Partial<ListenSettings>): void {
  current = { ...getListenSettings(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Private browsing can refuse storage; the settings still last until the page closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useListenSettings(): ListenSettings {
  return useSyncExternalStore(subscribe, getListenSettings, () => DEFAULTS);
}
