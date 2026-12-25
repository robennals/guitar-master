import { notFound } from 'next/navigation';
import { loadLevelTests } from '@/content/level-test';
import { loadContent } from '@/content/load';
import { LevelTest } from '@/lesson/LevelTest';

export const metadata = { title: 'Skip a level · Guitar Master' };

export default async function LevelTestPage({ params }: { params: Promise<{ level: string }> }) {
  const level = Number((await params).level);
  const parts = loadLevelTests()[level];
  if (!parts) notFound();
  return <LevelTest level={level} levelTitle={loadContent().levels[level]} parts={parts} />;
}
