import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AREA_STYLES, AreaBadge } from '@/components/areas';
import { AREA_LABELS } from '@/content/types';
import { loadContent } from '@/content/load';
import { renderMdx } from '@/lib/mdx';
import { progressionsForLesson } from '@/progressions/book';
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
    <main className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <article>
        <div className="mb-4 flex items-center gap-3">
          <AreaBadge area={skill.area} size="sm" />
          <p className="text-sm font-semibold tracking-wide text-stone-500 uppercase">
            <Link href={`/skills?area=${skill.area}`} className={`hover:underline ${AREA_STYLES[skill.area].text}`}>{AREA_LABELS[skill.area]}</Link> · Level {skill.level}
          </p>
        </div>
        <div className="flex items-start justify-between gap-4">
          <h1 className="mb-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{skill.title}</h1>
          {!skill.outline && (
            <Link href={`/skills/${id}/print`} className="mt-2 shrink-0 rounded-full bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow-sm ring-1 ring-stone-200 transition hover:ring-stone-300">
              Print / PDF
            </Link>
          )}
        </div>
        <p className="mb-8 text-xl text-stone-600">{skill.summary}</p>
        <SkillStatus skillId={id} />
        {skill.outline ? (
          <p className="mt-8 rounded-2xl border border-dashed border-stone-300 p-6 text-stone-600">
            Lesson coming soon. This skill is in the tree so you can see where it fits.
          </p>
        ) : (
          <div className="prose prose-stone prose-lg prose-code:before:content-none prose-code:after:content-none mt-10 max-w-none">{await renderMdx(skill.body)}</div>
        )}
        {skill.videos.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 font-display text-2xl font-semibold tracking-tight">Good videos on this</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {skill.videos.map((v) => (
                <li key={v.url}>
                  <a className="flex h-full items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm font-medium shadow-sm transition hover:shadow-md" href={v.url} target="_blank" rel="noreferrer">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600" aria-hidden>▶</span>
                    {v.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-12 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><SkillStatus skillId={id} compact /></div>
      </article>
      <aside className="space-y-4 text-sm lg:sticky lg:top-24 lg:self-start">
        <SidebarList title="Unlocks" items={usedBy.map((s) => ({ href: `/skills/${s.id}`, label: s.title }))} />
        <SidebarList title="Chord progressions" items={progressionsForLesson(id).map((s) => ({ href: `/progressions/${s.slug}`, label: s.name }))} />
        <SidebarList title="Used in songs" items={songs.map((s) => ({ href: `/songs/${s.id}`, label: `${s.title} — ${s.artist}` }))} />
      </aside>
    </main>
  );
}

function SidebarList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  if (!items.length) return null;
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">{title}</h2>
      <ul className="-mx-2">
        {items.map((i) => (
          <li key={i.href}>
            <Link className="block rounded-lg px-2 py-1.5 text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-950" href={i.href}>{i.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
