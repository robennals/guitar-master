import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { AREA_LABELS } from '@/content/types';
import { loadContent } from '@/content/load';
import { renderMdx } from '@/lib/mdx';
import { appOnlyItems, practiceSheetSource, type AppItem } from '@/print/lesson-parts';
import { practiceComponents, printComponents } from '@/print/print-components';
import { PrintToolbar } from '@/print/PrintToolbar';
import { qrSvg } from '@/print/qr';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const skill = loadContent().skills.get((await params).id);
  return { title: skill ? `${skill.title} (printable) · Guitar Master` : 'Guitar Master' };
}

const APP_ITEM_VERBS: Record<AppItem['kind'], string> = {
  listen: 'Listen and play along',
  ear: 'Ear training',
  timer: 'Time yourself',
  video: 'Watch',
};

/** A lesson laid out for paper: the explanation, then a practice sheet on a new page. */
export default async function PrintableLesson({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skill = loadContent().skills.get(id);
  if (!skill || skill.outline) notFound();

  const h = await headers();
  const lessonUrl = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/skills/${id}`;
  const appItems = appOnlyItems(skill.body, skill.videos);
  const heading = `${AREA_LABELS[skill.area]} · Level ${skill.level}`;

  return (
    <main className="print-layout mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">
      <PrintToolbar lessonHref={`/skills/${id}`} />

      <header className="mb-6">
        <p className="text-sm text-stone-500">{heading}</p>
        <h1 className="text-3xl font-semibold">{skill.title}</h1>
        <p className="mt-1 text-lg text-stone-600">{skill.summary}</p>
      </header>
      <section className="app-box mb-8 flex break-inside-avoid gap-6 rounded-xl border-2 border-stone-300 p-5">
        <div className="flex-1">
          <h2 className="mb-2 text-xl font-semibold">Use the app for</h2>
          {appItems.length ? (
            <ul className="list-disc space-y-1 pl-5">
              {appItems.map((item, i) => (
                <li key={i}><span className="font-medium">{APP_ITEM_VERBS[item.kind]}:</span> {item.label}</li>
              ))}
            </ul>
          ) : (
            <p>Nothing: this lesson works entirely on paper.</p>
          )}
          <p className="mt-3 text-sm text-stone-600">Scan the code to open this lesson on your phone, or go to {lessonUrl}</p>
        </div>
        <div
          role="img"
          aria-label="QR code linking to this lesson"
          className="h-28 w-28 shrink-0"
          dangerouslySetInnerHTML={{ __html: await qrSvg(lessonUrl) }}
        />
      </section>
      <div className="prose prose-stone prose-code:before:content-none prose-code:after:content-none max-w-none">
        {await renderMdx(skill.body, printComponents)}
      </div>


      <section className="practice-sheet mt-12 border-t-4 border-stone-800 pt-6 print:mt-0 print:border-t-0 print:pt-0">
        <p className="text-sm text-stone-500">{heading}</p>
        <h2 className="text-3xl font-semibold">Practice sheet</h2>
        <p className="mb-4 text-lg">{skill.title}</p>
        <div className="practice-body prose prose-stone max-w-none">
          {await renderMdx(practiceSheetSource(skill.body), practiceComponents)}
        </div>
      </section>
    </main>
  );
}
