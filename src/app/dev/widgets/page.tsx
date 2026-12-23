import { notFound } from 'next/navigation';
import { renderMdx } from '@/lib/mdx';

// A gallery of every lesson widget, rendered through the same MDX path as real lessons.
const GALLERY = `
# Widget gallery

<TabPlayer title="E minor pentatonic, open position" tex="\\tempo 90 . 0.6.8 3.6.8 0.5.8 2.5.8 0.4.8 2.4.8 0.3.8 2.3.8 | 0.2.8 3.2.8 0.1.8 3.1.8 r.2 |" />

<TabPlayer title="With how-to-think labels" tex="\\tempo 90 . 0.5{lr}.8{txt 'Hold Am'} 2.4{lr}.8 2.3{lr}.8 1.2{lr}.8 0.1{lr}.8 1.2{lr}.8 2.3{lr}.8 2.4{lr}.8 | 5.6.8{txt 'Am pentatonic, fret 5'} 8.6.8 5.5.8 7.5.8 5.4.8 7.4.8 5.3.8 7.3.8 |" />

<TabPlayer title="Open low E, then open A" speed={70} loop tex="\\tempo 70 . 0.6.4 0.6.4 0.6.4 0.6.4 | 0.5.4 0.5.4 0.5.4 0.5.4 |" />

<TabPlayer title="Two strings at once" speed={70} loop tex="\\tempo 70 . 0.4.4 2.4.4 0.3.4 (0.4 0.3).4 |" />

<TabPlayer title="Mystery" listenOnly tex="\\tempo 90 . 0.6.4 3.6.4 0.5.2 |" />

<TabPlayer title="Broken on purpose" tex="3.3 (((" />

<ChordRow>
  <ChordDiagram name="Em" frets="022000" fingers="023000" />
  <ChordDiagram name="C" frets="x32010" fingers="032010" />
  <ChordDiagram name="F" frets="133211" fingers="134211" barre={1} />
  <ChordDiagram name="B" frets="x-2-4-4-4-2" fingers="x-1-2-3-4-1" barre={2} />
</ChordRow>

<Fretboard scale="A minor pentatonic" from={5} to={8} />

<StrumPattern pattern="D-DU-UDU" frets="320003" tempo={90} />

<EarQuiz kind="chord-quality" options={["major", "minor"]} rounds={3} scoreKey="dev:major-minor" />

<ChangeTimer from="Em" to="C" scoreKey="dev:changes" seconds={5} />

<CleanStrums name="Em" frets="022000" fingers="023000" count={3} />

<Beats label="Rests and accents" pattern=">1 r0.5 0.5 2" />

<Picture name="guitar-parts" />

<Picture name="finger-numbers" />

<Picture name="behind-the-fret" />

<Picture name="chord-chart" />

<Picture name="strum-direction" />

<Picture name="tab-lines" />

<Callout kind="why">Callouts explain why a skill matters.</Callout>

<YouTube id="dQw4w9WgXcQ" title="Embedded video" />
`;

export default async function WidgetGallery() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <main className="prose mx-auto max-w-3xl px-4 py-8">{await renderMdx(GALLERY)}</main>;
}
