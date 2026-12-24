'use client';
import { createContext, useContext, useMemo } from 'react';
import type { Catalog, SkillSummary, SongSummary } from '@/content/catalog';
import type { TreeContent } from '@/tree/state';

interface CatalogValue {
  levels: string[];
  skills: Map<string, SkillSummary>;
  songs: Map<string, SongSummary>;
  tree: TreeContent;
}

const CatalogContext = createContext<CatalogValue | null>(null);

/** Makes every skill and song summary available to client components. */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const value = useMemo(() => {
    const skills = new Map(catalog.skills.map((s) => [s.id, s]));
    const songs = new Map(catalog.songs.map((s) => [s.id, s]));
    return { levels: catalog.levels, skills, songs, tree: { skills, songs } };
  }, [catalog]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return value;
}
