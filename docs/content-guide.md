# Writing lessons and songs

**Summary:** every skill and song is one MDX file under `content/`: YAML
frontmatter that places it in the tree, then a body of Markdown plus
interactive widgets. Lessons teach one skill from scratch, always explain
*why*, and always include something to play. Song pages analyse a song and
teach its core ideas, but never reproduce its full tab or lyrics. Run
`heavy run -- pnpm test` after every change: it checks every link between
files and parses every tab snippet.

## Who we're writing for

- **Complete beginners up to intermediate players.** Someone may arrive
  having never held a guitar, or having finished an app like Simply Guitar
  and stalled. Never assume knowledge a lesson's prerequisites don't give:
  every term, symbol, chord and technique must be explained in place or taught
  by a lesson in `requires` (or one those require). That includes chords in
  exercises, note names, Roman numerals, and `StrumPattern` arrows, which
  [strumming on the beat](../content/skills/rhythm/strumming-quarter-notes.mdx)
  explains (the tests check that one).
- **People doing the lessons in order.** "Next lesson" buttons follow level,
  then area, then file name, with prerequisites always first. When you add a
  lesson or change a `level`, check where it lands on `/skills`. Refer to other
  lessons by link, not as "the next lesson": the order can change.
- **People who want to understand, not just copy.** Every lesson says why
  the skill matters and how it connects to songs, improvising, writing and
  playing by ear.
- **Voice:** warm, plain English, short sentences, second person ("you").
  Explain a term the first time it appears. No filler, no hype.

## Skill files

Path: `content/skills/<area>/<id>.mdx`. Areas: foundations, chords, rhythm,
technique, lead, ear, theory, creativity.

```yaml
---
id: open-chord-em            # lowercase-with-dashes, never change once used (progress is stored by id)
title: "E minor"
level: 1                     # 0 = absolute basics; higher = later
area: chords
summary: "Your first chord: two fingers, all six strings."
requires: ["reading-chord-diagrams", "fretting-a-clean-note"]
outline: false               # true = in the tree but no lesson yet (body must then be empty)
videos:                      # optional: 0–2 genuinely good external lessons, URLs checked
  - { title: "JustinGuitar — E minor chord", url: "https://www.youtube.com/watch?v=..." }
---
```

### Lesson shape

Keep lessons focused: one skill, roughly 400–900 words plus widgets.

1. **Opening paragraph** — what you'll be able to do after this lesson.
2. **`<Callout kind="why">`** — why this skill matters, naming real songs or
   later skills it unlocks.
3. **How to do it** — numbered steps with diagrams (`ChordDiagram`,
   `Fretboard`, `TabPlayer`). Describe what the hands do and what it should
   sound like.
4. **Common problems** — buzzing, muted strings, losing the beat… and the fix
   for each.
5. **Exercises** — at least one interactive widget the learner plays along
   with. Start slow and build up; say what tempo to aim for.
6. **`<Callout kind="check">`** — "You're done when…": concrete, self-checkable
   criteria, e.g. "you can switch Em → C 30 times in a minute with every string
   ringing".

Use `##` headings for sections. Don't repeat the title as a heading (the page
shows it).

### Keeping text and diagrams together

- **Text must match the diagram.** When the text says which finger goes
  where, it must agree with the diagram's `fingers` string by string. A finger
  number repeated across strings (`013331`) means one finger lies flat across
  them; don't describe that as three separate fingers.
- **Say when there's more than one common fingering.** If players genuinely
  use several (open A, open G, the A-shape barre…), name them briefly and
  give each one the text describes in detail its own diagram.
- **Put text next to the thing it describes.** Each chord, shape or exercise
  gets its own heading (when there are several) with its diagram and its
  text together. Don't show a row of different shapes and explain them
  separately further down; split the row instead.

## Song files

Path: `content/songs/<id>.mdx`.

```yaml
---
id: creep
title: "Creep"
artist: "Radiohead"
key: G major
level: 3                       # where it sits in the song tree
unlocksAfter: ["let-it-be"]    # songs that should come first
outline: false
arrangements:                  # ways to play it, EASIEST FIRST
  - id: simplified-strum
    title: "Strummed with simpler chords"
    requires: ["open-chord-g", "open-chord-c", "common-strum-pattern"]
    tabs:                      # at least one; see "Tabs for each arrangement" below
      - { label: "Ultimate Guitar — chords with B7 and Cm (version 3)", url: "https://tabs.ultimate-guitar.com/tab/..." }
  - id: barre-strum
    title: "Strummed with full barre chords"
    requires: ["barre-a-shape", "common-strum-pattern"]
    tabs:
      - { label: "Ultimate Guitar — chords (most popular version)", url: "https://tabs.ultimate-guitar.com/tab/..." }
  - id: solo
    title: "The guitar solo"
    requires: ["minor-pentatonic-box-1", "string-bending", "vibrato"]
    tabs:
      - { label: "Ultimate Guitar — solo tab", url: "https://tabs.ultimate-guitar.com/tab/..." }
depths:                        # going deeper; each lists skills from the tree
  understand: ["borrowed-chords"]
  improvise: ["minor-pentatonic-box-1"]
  write: ["writing-a-chord-progression"]
  byEar: ["ear-minor-iv"]
links:
  recording: { label: "Official video", url: "https://www.youtube.com/watch?v=..." }
---
```

### Tabs for each arrangement

Every arrangement links to at least one full tab, shown on its card. The tab
must be playable with **only the skills that arrangement lists**: a
"simpler chords" arrangement links to a chord sheet that uses those simpler
chords, not one full of barre chords; a riff arrangement links to a tab of
the riff. Check the tab's content (its chords, positions and techniques)
before linking it. If no tab fits, change the arrangement's skills to match
the best tab rather than linking one the learner can't yet play.

**The learner must also be able to read everything on the page.** Read the
whole tab, not just the part you want, and check each thing on it against
the lessons the arrangement requires (and everything they require):

- **Chord sheets** need [reading a chord
  sheet](../content/skills/foundations/reading-a-chord-sheet.mdx): chords over
  lyrics, bar charts, repeats, N.C., and how to play chord names the learner
  hasn't learned yet. **Tabs** need [reading
  tab](../content/skills/foundations/reading-tab.mdx) and the technique lessons
  for their symbols (`b`, `r`, `~`, `/`…). The tests check that every
  arrangement inherits reading tab, and that chord sheets also inherit
  reading a chord sheet.
- **Say in the label what to use and what to skip** when the page holds more
  than the arrangement: "the solos start at [1st Solo]", "learn Guitar 1",
  "use the shapes on this page, not its chord boxes".
- **Drop tabs that are hard to read** (full rhythm notation, garbled symbols,
  chorus written as bare note names) when a cleaner tab covers the same part.

**Lead parts are arrangements too.** If the record has a solo, an intro lead
line or a melodic riff worth learning, give it its own arrangement listing
the lead skills it needs (scale shape, bends, slides, vibrato…) and link a
tab of that part, so the song isn't listed as chords only.

Skills are **general**, never song-specific: a song points at shared skills
("borrowed chords"), and what's special about the song goes in its body.

### Song page shape

1. **Overview** — what the song is and what it teaches.
2. **Key and progression** — the chords of each section in Roman numerals and
   chord names, with capo and tuning notes.
3. **Why it sounds like this** — the harmony, rhythm and arrangement ideas
   that give the song its character.
4. **Playing it** — one `##` section per arrangement, easiest first: chord
   diagrams, the strum or picking pattern (our own `StrumPattern` /
   `TabPlayer`), and where the arrangement simplifies the record.
5. **Improvise / Write like it / By ear** — short practical notes for each
   depth the song lists.
6. **`<Callout kind="warning">` "Check against the recording"** — anything
   the sources disagreed on.

### Copyright rules (strict)

- **Allowed:** the song's chord progression and strumming rhythm; our own
  simplified version of the song's core riff (a bar or two); our analysis.
- **Not allowed:** lyrics (not even a line), full transcriptions of any part,
  or copying text from tab sites. Refer to sections by name ("the chorus"),
  never by lyric.
- Always link to where the learner can read the full tab.

### Accuracy

Check each song against several sources (official/verified chord sheets,
well-rated tabs, lesson videos from known teachers). Note capo and tuning
(many recordings are tuned down a half step). Flag disagreements in the
warning callout rather than guessing silently.

## Widgets

All props are written as JSX. Numbers and arrays go in braces: `from={5}`,
`options={["major", "minor"]}`. Strings go in quotes.

| Widget | Props | Use for |
|---|---|---|
| `<TabPlayer tex="..." title="..." speed={70} loop />` | `tex` (alphaTex, required), `title`, `speed` (% of tempo, default 100), `loop`, `listenOnly` (an ear-training exercise whose tab is the answer: printouts send the learner to the app instead of showing it), `notation` (also draw standard notation above the tab) | Any exercise to read and play along with; shows tab as one line that scrolls past a cursor, with a speed slider, loop, metronome, count-in, and a choice of guitar. |
| `<ChordDiagram name="C" frets="x32010" fingers="032010" />` | `name`, `frets` (low E first; `x` = muted; use dashes for frets ≥ 10: `x-x-10-10-10-x`), `fingers` (same form, 0 = none), `barre={1}` (fret of a barre) | Chord shapes; includes a "Hear it" button. |
| `<ChordRow>…</ChordRow>` | — | Puts several `ChordDiagram`s side by side. |
| `<Fretboard scale="A minor pentatonic" from={5} to={8} labels="intervals" />` | `scale` ("<root> <major \| minor \| dorian \| mixolydian \| minor pentatonic \| major pentatonic \| blues>") **or** `notes="6:3,5:2"` (string:fret, 6 = low E), `from`, `to`, `labels` ("intervals" \| "names" \| "none") | Scales, note locations, chord tones. |
| `<StrumPattern pattern="D-DU-UDU" frets="320003" tempo={80} />` | `pattern`: 8 slots (eighths) or 16 (sixteenths) of `D`, `U`, `-`; `frets` (chord shape, default Em); `tempo` | Strum patterns, with a looping "Hear it". |
| `<EarQuiz kind="chord-quality" options={["major", "minor"]} rounds={10} scoreKey="ear:major-minor" />` | `kind`: "chord-quality" (options from: major, minor, dominant 7, major 7, minor 7), "interval" (minor 2nd … octave, e.g. "perfect 5th"), "chord-change" (I, ii, iii, IV, V, vi — plays I then the answer); `rounds`; `scoreKey` (unique, saved as the learner's best) | Ear training. |
| `<ChangeTimer from="Em" to="C" scoreKey="changes:em-c" />` | `from`, `to`, `scoreKey`, `seconds` (default 60) | One-minute chord changes; best count saved. |
| `<YouTube id="VIDEO_ID" title="..." />` | `id` (the `v=` part of the URL), `title` | Embedding one excellent external video. |
| `<Callout kind="why">…</Callout>` | `kind`: "why" \| "tip" \| "warning" \| "check" | Why it matters / tips / warnings / "You're done when…". |
| `<PracticeSheet>…</PracticeSheet>` | — | Overrides the printed practice sheet (see below). Shows nothing in the lesson. |

## Printouts

Every written lesson has a **Print / PDF** button. The printout has two parts:

- **Explanation:** the whole lesson, with a "Use the app for" box at the top
  listing every player, ear quiz, timer and video (including the lesson's
  recommended `videos`), plus a QR code to the lesson. Quizzes, timers and videos become a one-line pointer to the app.
- **Practice sheet:** a new page for the music stand. It's built
  automatically from the lesson:
  - first, the `Callout kind="check"` checklist
  - then every top-level `TabPlayer`, `ChordRow`, `ChordDiagram`,
    `StrumPattern` and `Fretboard`, in order, under the headings they sat
    under
  - with the paragraph just before each one, if it's short (an instruction,
    up to 280 characters)

  Widgets nested inside a callout are left off. So are `listenOnly` players.

Write lessons so the automatic sheet reads well: put a one- or two-sentence
instruction ("**2. Strum along.** Four down-strums per bar, start at 50%.")
right before each exercise. If the automatic sheet is still wrong for a
lesson, write the sheet yourself. The checklist is still added at the top:

```mdx
<PracticeSheet>

## Warm-up

<TabPlayer title="Open strings" tex="..." />

</PracticeSheet>
```

## alphaTex (the tab format)

Write `tex="..."` with double quotes (it may span several lines). Avoid
`tex={`...`}`: inside a JavaScript template literal `\t` becomes a tab and
silently breaks `\tempo` (the tests reject it).

- **Start** with `\tempo 80 .` (the `.` ends the header). Time signature
  `\ts 3 4` if not 4/4.
- **A note** is `fret.string.duration`. Strings: **1 = high e, 6 = low E**.
  Durations: 1 whole, 2 half, 4 quarter, 8 eighth, 16 sixteenth.
  `3.6.4` = 3rd fret, low E, quarter note.
- **A chord** is notes in brackets: `(0.6 2.5 2.4 0.3 0.2 0.1).4`.
- **Strums:** add `{bd}` (down) or `{bu}` (up) to a chord: `(0.6 2.5 2.4).8{bd}`.
- **Rest:** `r.4`. **Muted/dead note:** `x.6.8`. **Bar line:** `|`.
- **Techniques** (in braces after the fret.string): hammer-on/pull-off to the
  next note `{h}`, slide to the next note `{sl}`, bend `{b (0 4)}` (4 = a
  whole step), vibrato `{v}`, palm mute `{pm}`, let ring `{lr}`.
- **Note techniques go *before* the duration:** `3.1{h}.8`, `7.3{b (0 4)}.2`,
  `(0.6{pm} 2.5{pm}).8`. Written after it (`3.1.8{h}`) most fail with
  "Unrecognized property"; vibrato (`5.3.2{v}`) parses but becomes a
  whammy-bar wobble on the whole beat. The tests reject both.
  Only strum direction (`{bd}`, `{bu}`) goes after the duration.
- **Other tunings:** `\tuning (E4 B3 G3 D3 A2 D2)` in the header (this is
  drop D). List the **thinnest string first**; the other way round parses
  but every note sounds wrong. Chord diagrams' "Hear it" always plays
  standard tuning, so use tab players for other tunings, and name the
  tuning in the title (printouts leave the tuning line off).
- **Swing:** `\tf triplet8th` at the start of a bar plays pairs of eighths
  long-short until `\tf none`.
- **Held over, not struck (ties):** write `-` instead of a fret to hold the
  previous note on that string, e.g. `(-.4 -.3 -.2 -.1).4`. Use it for
  pushed changes (the chord arrives on the "and" before the beat) and for
  missed strums in swung patterns, which the player only swings when the
  eighths are written out.
- **A label on a strum:** put it in the same braces as the direction,
  `(...).4{bd txt 'G'}`; two separate brace groups don't parse.
- **Dynamics:** `{dy p}` … `{dy f}` after a duration sets the volume from
  that beat on (`ppp` to `fff`), for quiet-verse / loud-chorus exercises.
- **Example:** `tex="\tempo 70 . 0.6.8 3.6.8 0.5.8 2.5.8 0.4.8 2.4.8 0.3.8 2.3.8 |"`

### Labelling how to think about the notes

**Label a passage whenever the right way to play it isn't obvious from the
numbers.** A label is a short italic line drawn above the tab, on paper too.
Add it after the duration of the first note it applies to, in **single
quotes** (double quotes would end the `tex="..."` attribute):
`0.5{lr}.8{txt 'Hold Am'}`. With a `:8` default duration, give that note an
explicit one: `3.6{lr}.8{txt 'Hold G'}`.

Labels name one of the five kinds taught in
[seeing the shape behind a tab](../content/skills/technique/seeing-the-shape-in-tab.mdx):

- **A held chord, picked:** `Hold Am`.
- **A held chord with a moving finger:** `Hold Am, index off`, then
  `Index on` where it lands.
- **A scale position:** `A minor pentatonic, index at fret 5`.
- **A shape that moves:** `Power chord grip, moving`.
- **A line that moves:** `Index at fret 1`, then `Shift: index to fret 5`
  at each shift.

Keep labels to a few words, one per idea, at the note where it starts. Don't
label what the paragraph above already makes obvious in a simple exercise.

Keep exercises short (1–4 bars, loopable) and give a sensible starting tempo.

## Checking your work

- `heavy run -- pnpm test` — must pass. It reports unknown skill ids,
  cycles, outline/body mismatches and every alphaTex parse error with the
  file name.
- Look at the page in the browser (`/skills/<id>`, `/songs/<id>`) when you
  can.
