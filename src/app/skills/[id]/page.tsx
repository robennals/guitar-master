import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AREA_LABELS } from '@/content/types';
import { loadContent } from '@/content/load';
import { renderMdx } from '@/lib/mdx';
import { SkillStatus } from './SkillStatus';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const skill = loadContent().skills.get((await params).id);
  return { title: skill ? `${skill.title} · Guitar Master` : 'Guitar Master' };
}

export default async function SkillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = loadContent();
  const skill = content.skills.get(id);
  if (!skill) notFound();
  const usedBy = [...content.skills.values()].filter((s) => s.requires.includes(id));
  const songs = [...content.songs.values()].filter(
    (song) => song.arrangements.some((a) => a.requires.includes(id)) || Object.values(song.depths).some((d) => d.includes(id)),
  );

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-[1fr_260px]">
      <article>
        <p className="mb-1 text-sm text-stone-500">
          <Link href={`/skills?area=${skill.area}&view=list`} className="hover:underline">{AREA_LABELS[skill.area]}</Link> · Level {skill.level}
        </p>
        <div className="flex items-start justify-between gap-4">
          <h1 className="mb-2 text-3xl font-semibold">{skill.title}</h1>
          {!skill.outline && (
            <Link href={`/skills/${id}/print`} className="mt-1 shrink-0 rounded-md border border-stone-300 px-3 py-2 text-sm hover:bg-stone-100">
              Print / PDF
            </Link>
          )}
        </div>
        <p className="mb-6 text-lg text-stone-600">{skill.summary}</p>
        <SkillStatus skillId={id} />
        {skill.outline ? (
          <p className="mt-8 rounded-xl border border-dashed border-stone-300 p-6 text-stone-600">
            Lesson coming soon. This skill is in the tree so you can see where it fits.
          </p>
        ) : (
          <div className="prose prose-stone prose-code:before:content-none prose-code:after:content-none mt-8 max-w-none">{await renderMdx(skill.body)}</div>
        )}
        {skill.videos.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-2 text-xl font-semibold">Good videos on this</h2>
            <ul className="list-disc pl-6">
              {skill.videos.map((v) => (
                <li key={v.url}><a className="underline" href={v.url} target="_blank" rel="noreferrer">{v.title}</a></li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-10 border-t border-stone-200 pt-6"><SkillStatus skillId={id} compact /></div>
      </article>
      <aside className="space-y-6 text-sm">
        <SidebarList title="Unlocks" items={usedBy.map((s) => ({ href: `/skills/${s.id}`, label: s.title }))} />
        <SidebarList title="Used in songs" items={songs.map((s) => ({ href: `/songs/${s.id}`, label: `${s.title} — ${s.artist}` }))} />
      </aside>
    </main>
  );
}

function SidebarList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h2 className="mb-1 font-semibold uppercase tracking-wide text-stone-500">{title}</h2>
      <ul className="space-y-1">{items.map((i) => <li key={i.href}><Link className="hover:underline" href={i.href}>{i.label}</Link></li>)}</ul>
    </section>
  );
}
