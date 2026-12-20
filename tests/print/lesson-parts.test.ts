import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import { describe, expect, test } from 'vitest';
import { loadContent } from '@/content/load';
import { appOnlyItems, practiceSheetSource } from '@/print/lesson-parts';

const lesson = (s: string) => s.trim();

describe('practiceSheetSource', () => {
  test('collects tab, chords, strums and fretboards under their headings, in order', () => {
    const body = lesson(`
Intro text.

## A

Some words.

<TabPlayer title="One" tex="0.6.4" />

## B

<ChordRow>
  <ChordDiagram name="Em" frets="022000" />
</ChordRow>

More words.

<StrumPattern pattern="D-DU-UDU" />
`);
    expect(practiceSheetSource(body)).toBe(
      '## A\n\n<TabPlayer title="One" tex="0.6.4" />\n\n## B\n\n<ChordRow>\n  <ChordDiagram name="Em" frets="022000" />\n</ChordRow>\n\n<StrumPattern pattern="D-DU-UDU" />',
    );
  });

  test('collects ChordRow once, not its diagrams', () => {
    const out = practiceSheetSource('<ChordRow>\n  <ChordDiagram name="C" frets="x32010" />\n  <ChordDiagram name="G" frets="320003" />\n</ChordRow>');
    expect(out.match(/<ChordRow>/g)).toHaveLength(1);
    expect(out.match(/<ChordDiagram/g)).toHaveLength(2);
  });

  test('includes the check callout last and leaves other callouts out', () => {
    const body = lesson(`
<Callout kind="check">
Done when it rings.
</Callout>

## A

<Callout kind="tip">
A tip.
</Callout>

<Fretboard scale="A minor pentatonic" from={5} to={8} />
`);
    expect(practiceSheetSource(body)).toBe(
      '## A\n\n<Fretboard scale="A minor pentatonic" from={5} to={8} />\n\n<Callout kind="check">\nDone when it rings.\n</Callout>',
    );
  });

  test('drops headings with nothing under them', () => {
    const body = lesson(`
## Why

Words only.

### Nothing here

## Exercise

<TabPlayer tex="0.6.4" />
`);
    expect(practiceSheetSource(body)).toBe('## Exercise\n\n<TabPlayer tex="0.6.4" />');
  });

  test('keeps a parent heading when only its subheading has items', () => {
    const body = '## Exercises\n\n### One\n\n<TabPlayer tex="0.6.4" />';
    expect(practiceSheetSource(body)).toBe('## Exercises\n\n### One\n\n<TabPlayer tex="0.6.4" />');
  });

  test('uses a PracticeSheet block when present', () => {
    const body = lesson(`
## A

<TabPlayer tex="0.6.4" />

<PracticeSheet>

## Just this

<TabPlayer tex="3.6.4" />

</PracticeSheet>
`);
    expect(practiceSheetSource(body)).toBe('## Just this\n\n<TabPlayer tex="3.6.4" />');
  });
});

describe('appOnlyItems', () => {
  test('lists players, ear quizzes, timers and videos', () => {
    const body = lesson(`
<TabPlayer title="Open strings" tex="0.6.4" />

<TabPlayer tex="0.5.4" />

<Callout kind="tip">
<EarQuiz kind="chord-quality" options={["major", "minor"]} />
</Callout>

<ChangeTimer from="Em" to="C" scoreKey="x" />

<YouTube id="abc" title="Justin on strumming" />

<ChordDiagram name="Em" frets="022000" />
`);
    expect(appOnlyItems(body)).toEqual([
      { kind: 'listen', label: 'Open strings' },
      { kind: 'listen', label: 'Listen and play along' },
      { kind: 'ear', label: 'Ear quiz' },
      { kind: 'timer', label: 'Chord-change timer: Em → C' },
      { kind: 'video', label: 'Justin on strumming' },
    ]);
  });
});

describe('every written lesson', () => {
  const lessons = [...loadContent().skills.values()].filter((s) => !s.outline);
  test.each(lessons.map((s) => [s.id, s] as const))('%s has a practice sheet that compiles and ends with its checklist', async (_, skill) => {
    const sheet = practiceSheetSource(skill.body);
    await expect(compile(sheet, { remarkPlugins: [remarkGfm] })).resolves.toBeTruthy();
    expect(sheet.trimEnd()).toMatch(/<Callout kind="check">[\s\S]*<\/Callout>$/);
  });
});
