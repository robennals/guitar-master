# Writing lessons and songs

**Summary:** every skill and song is one MDX file under `content/`: YAML
frontmatter that places it in the tree, then a body of Markdown plus
interactive widgets. A lesson teaches one skill as a run of **cards** that each
fill the screen: mostly exercises, with short explanations between them. Song
pages analyse a song and teach its core ideas, but never reproduce its full tab
or lyrics, unless [nobody owns it](#songs-with-full-tabs). Run
`heavy run -- pnpm test` after every change: it checks every link between
files and parses every tab snippet.

## Who we're writing for

- **Complete beginners up to intermediate players.** Someone may arrive
  having never held a guitar, or having finished an app like Simply Guitar
  and stalled. Never assume knowledge a lesson's prerequisites don't give:
  every term, symbol, chord and technique must be explained in place or taught
  by a lesson in `requires` (or one those require).
- **People doing the lessons in order.** [content/course.yaml](../content/course.yaml)
  lists every lesson in order, and decides its level and what "Next" leads to. A
  lesson comes after everything it requires. Refer to other lessons by link, not
  as "the next lesson": the order can change.
- **People with a guitar in their hands.** They learn by playing, so get to
  something to play within a card or two, and never go more than two
  explanations without an exercise. Say *why* briefly, where it helps.
- **Voice:** warm, plain English, short sentences, second person ("you").
  Explain a term the first time it appears. No filler, no hype.

## Every lesson is a tune

**A lesson exists so someone can have fun playing something they couldn't play
before.** Technique is how they get there, never the point.

- **Real music, soon.** By the second or third card the learner plays something
  they'd recognise, or something that sounds good on its own. A few bars of a real
  riff or chord loop is right: enough to show the skill at work in a tune they
  know, never enough to play the song. For anything longer, use tunes nobody
  owns ("Ode to Joy", "When the Saints", "Greensleeves").
- **Get the notes right.** Only name a song if you're sure of its riff or chords.
  If you simplified it, say so in a More note. If you're not sure, use a tune you
  know or write your own and don't put a famous name on it.
- **No busywork.** No scale run, finger exercise or "play this four times" that
  isn't on the way to a tune on the next card. One small drill for the hard moment
  of a tune is fine: "Just the jump".
- **End by making something.** The last exercise lets the learner noodle: change
  the riff, choose the order, find a tune. Give a start and one or two ideas, and
  make sure it can't sound bad.
- **Say why it's fun, not that it is.** "A detective riff with one F♯ in it", not
  "This is a fun exercise!"
- **`tunes`** in the frontmatter lists the one to three tunes people will play, and
  shows on the lesson's row as "You'll play: …".
- **Spread the songs around.** A tune can be in three lessons at most, which a test
  checks. Lots of songs share the same chords, so choose one we haven't used.

## One skill per lesson

**A lesson teaches exactly one new thing, and its title says what.** Everything
else in it comes from lessons it requires, directly or through others. **Nothing
may ever rely on something untaught.** The tests (`src/content/sequence.ts`) check
chord shapes, tab techniques, how far up the neck and how far apart the notes are,
and a list of jargon. You check the rest.

- **A word that's taught later** may appear only where the learner will meet it
  anyway, such as in a tab online. Say in plain words what it means and link to its
  lesson: "**PM** means palm mute, a soft chug you'll learn in [Palm muting](/skills/palm-muting)".
- **Frets above 4** need [higher up](../content/skills/technique/higher-positions.mdx).
  **More than four frets from lowest to highest** needs
  [moving your hand](../content/skills/technique/shifting.mdx).

- **If an exercise needs something untaught, cut it.** Don't explain it on the
  side, and don't quietly add a hard prerequisite to an easy lesson. If it's worth
  having, it's a lesson of its own.
- **Each step is small.** A lesson is a little harder than the ones it requires,
  never a lot. Within it, each exercise is a little harder than the last.
- **Changes are the hardest thing for a beginner.** When something new leads into
  a chord, first give a whole bar of silence to get there, then two beats, then
  one. Never go straight from picked notes into a chord before
  [from a riff into a chord](../content/skills/technique/riff-into-a-chord.mdx).
- **Playing around inside a chord comes in this order,** each with its own lesson:
  [nothing moves](../content/skills/technique/arpeggio-picking.mdx), then
  [a finger lifts](../content/skills/technique/riffs-that-lift-a-finger.mdx), then
  [a finger is added or moves](../content/skills/technique/riffs-that-add-a-finger.mdx).
- **One fingering per chord.** Teach one and use it everywhere. Another way to play
  it gets its own lesson, and lessons that don't require that one don't mention it.
  G is `320003`/`320004` and A is `x02220`/`001230`.
- **Say what the hand does in ordinary words.** Not "index hops" or "ring on":
  write "move your index finger to the D string", or leave it to the tab.
- **Finish with the skill in use,** in something that sounds like music.

## Skill files

Path: `content/skills/<area>/<id>.mdx`. Areas: foundations, chords, rhythm,
technique, lead, ear, theory, creativity.

```yaml
---
id: open-chord-em            # lowercase-with-dashes, never change once used (progress is stored by id)
title: "Your first chord: E minor"
area: chords
summary: "Two fingers, all six strings, and it already sounds like a song."
requires: ["tuning-the-guitar"]
tunes: ["We Will Rock You (the beat)"]  # 1–3 things they'll play that they'd know, in plain words
newChords: ["022000/023000"]  # chord shapes it teaches, as frets/fingers; [] or left out if none
outline: false               # true = in the tree but no lesson yet (body must then be empty)
videos:                      # optional: 0–2 genuinely good external lessons, URLs checked
  - { title: "JustinGuitar — E minor chord", url: "https://www.youtube.com/watch?v=..." }
---
```

### Lesson cards

A lesson's body is only `<Explain>` and `<Exercise>` cards, ending with one
`<Done>`. [open-chord-em](../content/skills/chords/open-chord-em.mdx) is the
model. The tests check the format and the limits below, which are what fits on a
phone.

```mdx
<Explain title="Space is time">

A strum that lasts one beat is a **quarter note**. One that rings for two beats is a **half note**.

<Beats label="Quarter notes" pattern="1 1 1 1" />

</Explain>

<Exercise title="Four strums a bar">

Strum on every beat. Count "1, 2, 3, 4" out loud.

<ChordDiagram name="Em" frets="022000" fingers="023000" />

<TabPlayer title="Em, four strums a bar" speed={60} loop tex="..." />

<More title="If you speed up">

Nearly everyone does. Counting out loud fixes it.

</More>

</Exercise>

<Done>

- Play "Four strums a bar" at 100% without stopping

</Done>
```

- **`<Explain title>`** is one idea in at most **60 words**, beside a picture:
  any widget or table in it. Most should have one. Never explain what an exercise
  could show.
- **`<Exercise title>`** is one thing to do. Its paragraphs are the instruction,
  shown in a line above it: at most **40 words**, usually one or two short
  sentences. Below that, the exercise fills the screen: one `TabPlayer`,
  `CleanStrums`, `ChangeTimer`, `EarQuiz`, `StrumPattern`, `Fretboard`, a
  `ChordRow`, or a short list of steps for something done away from the app.
- **Chords beside tab:** put the shapes an exercise uses in it, as a
  `ChordDiagram` or a `ChordRow`, and they show small beside the instruction.
  Where a phone hasn't the height for them and the tab, they move behind More,
  as does any instruction past three lines, so put what matters most first.
  Nothing else can share a card with a `TabPlayer`.
- **`<More title>`** is a note behind the exercise's More button, for help only
  some people need or a short why. At most **3 notes of 45 words**. Most
  exercises need none.
- **`<Done>`** is a checklist of three to six things to be able to do, at most
  **90 words**. Name exercises by their titles.
- **Titles** are at most 40 characters, different within a lesson, and say what
  happens ("Lift off on beat 4"), not "Exercise 3". Capitals as in a sentence.
- **Five to nine cards** is about right. One small skill rarely needs more.
- **Order:** start with something to play if the learner can do it without being
  told more. Teach an idea just before the exercise that uses it. Each exercise
  should ask for something the last one didn't; drop ones that only repeat the
  same movement. Finish with one that puts the lesson together.

### Say it once

Nothing is explained twice. If an earlier lesson (in `requires`, or one those
require) taught it, use it without comment, or link to it if someone might have
forgotten. In particular:

| Taught in | Don't explain again |
|---|---|
| [open-chord-em](../content/skills/chords/open-chord-em.mdx) | Reading chord charts, pressing close behind the fret, dead or buzzing strings, sore fingers |
| [first-strum](../content/skills/rhythm/first-strum.mdx) | Holding the pick, counting beats and bars |
| [reading-tab](../content/skills/foundations/reading-tab.mdx) | Tab's lines and numbers, stacks, which way its arrows point, the player's controls, Listen, setting the microphone's sensitivity |
| [riffs-that-lift-a-finger](../content/skills/technique/riffs-that-lift-a-finger.mdx) | What a riff is |
| [one-finger-per-fret](../content/skills/technique/one-finger-per-fret.mdx), [higher up](../content/skills/technique/higher-positions.mdx) | Which finger plays which fret, and what "index finger at fret 5" means |
| [same-note-different-string](../content/skills/theory/same-note-different-string.mdx) | The fret 5 rule |
| [strumming-fewer-strings](../content/skills/technique/strumming-fewer-strings.mdx) | × on a chart, where to start a strum |
| [changing-chords](../content/skills/technique/changing-chords.mdx) | Moving fingers together, how one-minute changes work |
| [strumming-quarter-notes](../content/skills/rhythm/strumming-quarter-notes.mdx) | Never stopping the strum for a change |
| [lifting-off-early](../content/skills/technique/lifting-off-early.mdx) | Open strings on the last strum before a change |
| [reading-strum-arrows](../content/skills/rhythm/reading-strum-arrows.mdx) | `StrumPattern` arrows, "and" |
| [strumming-eighth-notes](../content/skills/rhythm/strumming-eighth-notes.mdx) | Down-up strumming |
| [the-musical-alphabet](../content/skills/theory/the-musical-alphabet.mdx) | Note names, sharps and flats |
| [why-major-and-minor-sound-different](../content/skills/theory/why-major-and-minor-sound-different.mdx) | Root, 3rd and 5th, and why a chord repeats its notes. From this lesson on, charts show a chord's notes, so don't spend a card listing them |

- **Not which finger goes where.** After open-chord-em the chart says it. Only
  mention a finger when there's something the chart can't show: which one stays
  down, which one is hardest, a choice of fingerings.
- **Not general practice advice.** "Start slow", "aim for 100%", "loop it" and
  "count out loud" are left out: the player opens at the `speed` you give it and
  the checklist says how fast is fast enough.
- **Not lists of songs.** Name a tune because the learner is playing it on this
  card. The app already lists the songs that use each skill.

### Keeping text and diagrams together

- **Text must match the diagram** wherever it mentions a finger, string or fret. A
  finger number repeated across strings (`013331`) means one finger lies flat
  across them.
- **Say when there's more than one common fingering.** If players genuinely
  use several (open A, open G, the A-shape barre…), name them briefly and
  give each one the text describes in detail its own diagram.
- **Put text on the same card as the thing it describes.**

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

**`requires` must cover every note we show.** The tests check each `## Playing it`
section, in order, against its arrangement's skills. A riff that reaches fret 5
needs `higher-positions`; one that travels needs `shifting`.
A chord shape no required lesson teaches is allowed only if the song page charts
it. The page then lists it by itself, under "New chords, taught below".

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

### Songs with full tabs

A song **nobody owns** has its full tab on the page, and is listed under
[Full tabs](/songs/full-tabs) instead of with the modern songs. Set
`publicDomain`, and give every arrangement a `fullTab` in place of `tabs`:

```yaml
publicDomain:
  collection: carols           # carols, classical, traditional or popular
  origin: "Franz Gruber wrote the tune in 1818"   # shown on the page, so no full stop
arrangements:
  - id: tune
    title: "The tune, one note at a time"
    requires: ["one-finger-per-fret", "long-and-short-notes"]
    fullTab:
      setup: '\tempo 90 \ts 3 4'  # settings for the whole song; none can change partway
      hand: fret 1             # as on a TabPlayer; a part can have its own
      speed: 70                # optional, % of tempo to start at
      parts:                   # in the order they're played; a repeat is written out
        - id: opening
          title: "Silent night"
          tex: |-
            0.3.4{d ch 'C'} 2.3.8 0.3.4 | 2.4.2{d} |
          words: "Si- _ lent night"  # optional; see below
```

Its body can use two more widgets:

| Widget | Props | Use for |
|---|---|---|
| `<FullTab arrangement="tune" />` | `arrangement` | The whole song, with its parts named above the tab. Every arrangement's "Playing it" section needs one. |
| `<PracticeTab title="Practise the climb" arrangement="tune" part="ending" bars="1-4" speed={60} />` | `title`, `arrangement`, `part`; `bars` within the part (default all of it); `speed` (default 60); `backing` (chords to improvise over) | Practising a hard bit, on a loop. It's cut from the full tab, so the two always match. Say what's hard about it above. |

- **Be sure nobody owns it.** The tune has to be out of copyright both in the US
  (published over 95 years ago) and where copyright lasts 70 years after the writer's
  death. A traditional tune can still be owned if someone collected or arranged it
  recently: the *Scarborough Fair* everyone knows was first written down in 1947, so
  it's left out. Make our own arrangement, never a copy of a modern one.
- **Check the notes against a published score**, such as
  [Mutopia](https://www.mutopiaproject.org), and say on the page what we changed or left out.
- **Give it its words,** if it's sung, so people strumming know when to change chord. Write
  them once, in the tune's parts: a syllable for each note, `-` after one that the next
  carries on, and `_` for a note that holds the syllable before it. They show under the tab
  of every arrangement that has parts with the same ids, which need the same bars. The
  words have to be out of copyright too, by the same two rules as the tune.
- **Fill every bar.** Start a pickup bar with rests. The tests check that each bar adds up.
- **The page shape is the same,** with "How it works" for the key, the chords and why it
  sounds like that, and "Improvise on it" with ideas taken from the song itself and a
  `backing` loop.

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

These are for songs somebody owns, which is any without `publicDomain`.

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
| `<TabPlayer tex="..." title="..." hand="fret 5" speed={70} loop />` | `tex` (alphaTex, required), `title`, `hand` (how the fretting hand plays it, see [below](#saying-how-to-play-it)), `speed` (% of tempo, default 100), `loop` (whether it loops until the learner chooses for themselves, which then goes for every player), `listenOnly` (an ear-training exercise whose tab is the answer: it's covered until the learner presses "Show the tab", and printouts leave it out), `backing` (chords to improvise over: hides Listen, which would grade the learner against them), `notation` (also draw standard notation above the tab) | Any exercise to read and play along with; shows tab as one line that scrolls past a cursor, with each bar as wide as it is long in time, with a Play button and, under Options, speed, size, loop, metronome, count-in, a choice of guitar, and Listen, which grades what the learner plays and counts the notes they get right. With loop on, the first bar shows again, faded, after the last; don't write it out yourself. |
| `<ChordDiagram name="C" frets="x32010" fingers="032010" />` | `name` (also spells the notes written under the strings), `frets` (low E first; `x` = muted; use dashes for frets ≥ 10: `x-x-10-10-10-x`), `fingers` (same form, 0 = none), `barre={1}` (fret of a barre) | Chord shapes; includes a "Hear it" button. |
| `<PlayAlong name="Em" frets="022000" fingers="023000" pattern="6 3 2 1 2 3" tempo={140} count={4} />` | `name`, `frets`, `fingers` as `ChordDiagram`; `pattern`: what to hit on each beat, as string numbers (`6` is the thickest, `321` strums three, `-` is silent); `tempo`; `count` (beats in a bar, to number them) | Picking and strumming before the learner can read tab. After reading-tab, use a `TabPlayer` unless it's for noodling. |
| `<MicSetup />` | — | Turns on the microphone and sets how sensitive Listen is. Only [reading-tab](../content/skills/foundations/reading-tab.mdx) needs it: every player offers the same thing the first time Listen is used, and under Options after that. |
| `<Tuner />` | — | Hears any string and shows how far to turn it. |
| `<ChordRow>…</ChordRow>` | — | Puts several `ChordDiagram`s side by side. |
| `<CleanStrums name="Em" frets="022000" fingers="023000" count={10} />` | as `ChordDiagram`, and `count` (default 10) | "Strum it cleanly ten times". Listens and counts the strums where the whole chord rang, naming the string it didn't hear, or a string marked × that rang and clashes; or the learner counts. Good early in a new chord's lesson. |
| `<Beats label="Half notes" pattern="2 2" />` | `pattern`: lengths in beats, adding up to whole bars; `r1` is a silent beat, `>1` a louder one; `label`; `beats` in a bar (default 4) | A picture of how long notes last. Stack two to compare. |
| `<Picture name="strum-direction" />` | `guitar-parts`, `finger-numbers`, `behind-the-fret`, `chord-chart`, `strum-direction`, `tab-lines` | Drawings, in `src/widgets/Pictures.tsx`. |
| `<Fretboard scale="A minor pentatonic" from={5} to={8} labels="intervals" />` | `scale` ("<root> <major \| minor \| dorian \| mixolydian \| minor pentatonic \| major pentatonic \| blues>") **or** `notes="6:3,5:2"` (string:fret, 6 = low E), `from`, `to`, `labels` ("intervals" \| "names" \| "none") | Scales, note locations, chord tones. |
| `<StrumPattern pattern="D-DU-UDU" frets="320003" tempo={80} />` | `pattern`: 8 slots (eighths) or 16 (sixteenths) of `D`, `U`, `-`; `frets` (chord shape, default Em); `tempo` | Strum patterns, with a looping "Hear it". |
| `<EarQuiz kind="chord-quality" options={["major", "minor"]} rounds={10} scoreKey="ear:major-minor" />` | `kind`: "chord-quality" (options from: major, minor, dominant 7, major 7, minor 7), "interval" (minor 2nd … octave, e.g. "perfect 5th"), "chord-change" (I, ii, iii, IV, V, vi — plays I then the answer); `rounds`; `scoreKey` (unique, saved as the learner's best) | Ear training. |
| `<ChangeTimer from="Em" to="C" scoreKey="changes:em-c" />` | `from`, `to`, `scoreKey`, `seconds` (default 60) | One-minute chord changes; best count saved. Can listen and count the clean changes itself, when the [chord book](chord-book.md) has both chords. |
| `<YouTube id="VIDEO_ID" title="..." />` | `id` (the `v=` part of the URL), `title` | Embedding one excellent external video. |
| `<Callout kind="why">…</Callout>` | `kind`: "why" \| "tip" \| "warning" \| "check" | Song pages only. Lessons use cards. |

## Printouts

Every written lesson has a **Print / PDF** link in the list of cards (tap the
lesson's title). It's one sideways page per exercise: the explanations before it at the
top, then the exercise with its More notes, then a last page with the checklist.
Quizzes, timers and videos become a one-line pointer to the app, and
`CleanStrums` becomes boxes to tick.

Keep to two explanations in a row at most, or the page overflows.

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
- **Chord names:** `ch 'Em'` writes the chord's name in bold above the tab, the same size as the fret numbers. Put it on
  the first note of every bar that has a chord, and wherever the chord changes:
  `(0.6 2.5 2.4 0.3 0.2 0.1).4{bd ch 'Em'}`. Use the plain name ("G", not "G (four
  fingers)"). The tests check strummed bars. A picked chord gets one too.
- **Other labels:** `txt 'Lift off'`, in the same braces: `{bd ch 'Em' txt 'Verse'}`.
  Two separate brace groups don't parse.
- **Dynamics:** `{dy p}` … `{dy f}` after a duration sets the volume from
  that beat on (`ppp` to `fff`), for quiet-verse / loud-chorus exercises.
- **Example:** `tex="\tempo 70 . 0.6.8 3.6.8 0.5.8 2.5.8 0.4.8 2.4.8 0.3.8 2.3.8 |"`

### Saying how to play it

**Every tab says how the fretting hand plays it,** in a line above it. Set `hand`
on each `TabPlayer`, in lessons and songs. Leave it out only when the tab is all
strums or all open strings, which the app can tell.

| `hand` | Shows | Use for |
|---|---|---|
| `chord` | Picking around a chord you hold | The chord stays down; a finger may lift, or one may be added |
| `fret 5` | One finger per fret, index finger at fret 5 | A tune in one place |
| `frets 7, 5, 2` | …index finger at fret 7, then 5, then 2 | A tune that shifts |
| `chord, then fret 1` | A chord you hold, then: one finger per fret… | A riff that mixes them |
| `shape` | One hand shape that moves | Power chords, barre chords, thirds |
| `any` | Any finger you like | Finding notes, before one finger per fret |
| `open`, `strum` | Open strings; strumming chords | When the app can't tell |
| `slide`, `tap` | With a slide; both hands on the neck | Those lessons |

The tests check that every fret is within reach of the ones you give.

### Labelling how to think about the notes

**Label a passage whenever the right way to play it isn't obvious from the
numbers.** A label is a short italic line drawn above the tab, on paper too.
Add it after the duration of the first note it applies to, in **single
quotes** (double quotes would end the `tex="..."` attribute):
`0.5{lr}.8{txt 'Hold' ch 'Am'}`. With a `:8` default duration, give that note an
explicit one: `3.6{lr}.8{txt 'Hold' ch 'G'}`.

Labels name one of the five kinds taught in
[seeing the shape behind a tab](../content/skills/technique/seeing-the-shape-in-tab.mdx):

- **A held chord, picked:** `txt 'Hold' ch 'Am'`.
- **A held chord with a moving finger:** the same, then `txt 'Lift index'` and
  `txt 'Index back'` where they happen.
- **A scale position:** `A minor pentatonic, index at fret 5`.
- **A shape that moves:** `Power chord grip, moving`.
- **A line that moves:** `Index at fret 1`, then `Shift: index to fret 5`
  at each shift.

Keep labels to a few words, one per idea, at the note where it starts. Don't
label what the paragraph above already makes obvious in a simple exercise.

Keep exercises short (1–4 bars, loopable) and give a sensible starting tempo.

## Level tests

[content/level-tests.yaml](../content/level-tests.yaml) has one list of parts per
level, in order. Passing them all marks every lesson up to that level done, for
someone who can already play. Each part is judged by the app: `tab` (Listen grades
it at full speed), `changes` (counted by ear), `ear` (a quiz) or `questions` (the
right answer first; the app shuffles them). Test what the level teaches, with music
the lessons don't already use, and `proves` in a few words.

## Checking your work

- `heavy run -- pnpm test` — must pass. It reports unknown skill ids,
  cycles, outline/body mismatches and every alphaTex parse error with the
  file name.
- `LESSONS=open-chord-a,open-chord-d heavy run -- npx vitest run tests/content` —
  the same for a few lessons, including what they use that hasn't been taught.
- Look at the page in the browser (`/skills/<id>`, `/songs/<id>`) when you
  can.
