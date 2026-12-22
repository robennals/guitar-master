'use client';
import { useSyncExternalStore } from 'react';
import type { z } from 'zod';

export interface SavedSetting<T> {
  get(): T;
  set(value: T): void;
  /** Calls `listener` whenever the setting changes. Returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** The setting's value, kept up to date in a component. */
  use(): T;
}

/** A setting shared by the whole page and kept in this browser under `key`. Anything saved that `schema` rejects counts as unset. */
export function savedSetting<T>(key: string, schema: z.ZodType<T>, fallback: T): SavedSetting<T> {
  let current: { value: T } | null = null;
  const listeners = new Set<() => void>();

  function load(): T {
    try {
      const parsed = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'));
      return parsed.success ? parsed.data : fallback;
    } catch {
      return fallback;
    }
  }

  function get(): T {
    current ??= { value: load() };
    return current.value;
  }

  function set(value: T): void {
    current = { value };
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing can refuse storage; the setting still lasts until the page closes.
    }
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get, () => fallback) };
}
