import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { AREA_LABELS } from '@/content/types';
import { loadContent } from '@/content/load';
import { readLesson } from '@/lesson/cards';
import { knowsChartNotes } from '@/lesson/chart-notes';
import { ChartNotesProvider } from '@/widgets/ChordDiagram';
import { renderMdx } from '@/lib/mdx';
import { printPages } from '@/print/pages';
import { printComponents } from '@/print/print-components';
import { PrintSheet } from '@/print/PrintSheet';
import { PrintToolbar } from '@/print/PrintToolbar';
import { qrSvg } from '@/print/qr';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const skill = loadContent().skills.get((await params).id);
  return { title: skill ? `${skill.title} (printable) · Guitar Master` : 'Guitar Master' };
}

const render = (source: string) => (source ? renderMdx(source, printComponents) : null);

/** A lesson laid out for paper: a sideways page for each exercise, then the checklist. */
export default async function PrintableLesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = loadContent();
  const skill = content.skills.get(id);
  if (!skill || skill.outline) notFound();

  const h = await headers();
  const lessonUrl = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/skills/${id}`;
  const lesson = readLesson(skill.body);
  const pages = printPages(lesson);
  const qr = await qrSvg(lessonUrl);

  return (
    <main className="print-layout mx-auto max-w-5xl px-4 py-8 print:max-w-none print:p-0">
      <PrintToolbar lessonHref={`/skills/${id}`} />
      <ChartNotesProvider show={knowsChartNotes(content, skill)}>
      <div className="overflow-x-auto print:overflow-visible">
        {pages.map(async ({ explanations, exercise }, i) => (
          <PrintSheet key={exercise?.title ?? 'checklist'}>
            <header className="mb-4 flex items-start justify-between gap-6 border-b border-stone-300 pb-2 text-sm text-stone-600">
              {i === 0 ? (
                <>
                  <div>
                    <p>{AREA_LABELS[skill.area]} · Level {skill.level}</p>
                    <h1 className="font-display text-3xl font-semibold text-stone-900">{skill.title}</h1>
                    <p>To play along, scan the code or go to {lessonUrl}</p>
                  </div>
                  <div role="img" aria-label="QR code linking to this lesson" className="size-20 shrink-0 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
                </>
              ) : (
                <p>{skill.title}</p>
              )}
              {i > 0 && <p>{i + 1} of {pages.length}</p>}
            </header>
            {explanations.map(async (card) => (
              <section key={card.title} className={`print-explanation mb-4 grid items-center gap-8 border-l-4 text-[0.95rem] border-amber-500 pl-4 ${card.visual ? 'grid-cols-[3fr_2fr]' : ''}`}>
                <div className="card-text">
                  <h2 className="font-semibold">{card.title}</h2>
                  {await render(card.text)}
                </div>
                {card.visual && <div className="min-w-0">{await render(card.visual)}</div>}
              </section>
            ))}
            {exercise ? (
              <>
                <div className="mb-3 flex items-center gap-8">
                  <div className="card-text flex-1">
                    <h2 className="font-display text-2xl font-semibold">{exercise.title}</h2>
                    {await render(exercise.text)}
                  </div>
                  {exercise.chords && <div className="card-chords flex shrink-0 gap-2">{await render(exercise.chords)}</div>}
                </div>
                <div className="card-text">{await render(exercise.stage)}</div>
                {exercise.notes.length > 0 && (
                  <div className="mt-4 flex gap-8 text-sm">
                    {exercise.notes.map(async (n) => (
                      <div key={n.title} className="card-text flex-1">
                        <h3 className="font-semibold">{n.title}</h3>
                        {await render(n.source)}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="card-text text-lg">
                <h2 className="mb-2 font-display text-2xl font-semibold">Can you do this?</h2>
                {await render(lesson.done)}
              </div>
            )}
          </PrintSheet>
        ))}
      </div>
      </ChartNotesProvider>
    </main>
  );
}
