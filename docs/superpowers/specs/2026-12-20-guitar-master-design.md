# Guitar Master — Design

**Summary:** a web app that teaches guitar from the very basics to a level where
you understand songs well enough to play them, improvise over them, write
similar songs, and work songs out by ear. It is organised as a **skill tree**
(lessons with explanations, diagrams and playable exercises) and a **song tree**
(famous songs chosen so each one practises the skills just learned). Lessons
live in the repo as files that use a growing set of interactive widgets. The
first round of work builds the app plus the first few levels of the tree, for
Rob to give feedback on before going further.

## Intent and the why

- **Who it's for:** first Rob, who finished Simply Guitar and then stalled:
  tabs for songs he wanted felt too hard, used tricky chords, or didn't sound
  like the song. Later, possibly other learners.
- **What "good at guitar" means here:** not just playing songs from tab, but
  understanding their structure — why the chords go together, what makes them
  sound the way they do — well enough to improvise around them, write songs in
  that style, and play a song by ear without looking up tab.
- **Why Simply Guitar wasn't enough:** a clear sequence of lessons was
  enjoyable, but it ended without a path onward and without teaching the
  "why". This app keeps the clear sequence and goes much further.

## Goals

- **A skill tree from zero to advanced.** Starts at holding and tuning the
  guitar, so it's useful to other people; a learner who knows the early
  material can skip it quickly. Goes far past Simply Guitar: barre chords,
  chords up the neck, scales across the neck, lead techniques, ear training,
  harmony (keys, progressions, borrowed chords), improvising, songwriting,
  transcribing by ear.
- **Each skill is a lesson:** text explanation, diagrams, exercises (mostly a
  scrolling tab with a moving cursor and sound), and optionally links to good
  YouTube explanations.
- **Self-marked progress, no sign-in required.** The learner marks a skill
  done when they feel they've mastered it. Done skills unlock the skills that
  depend on them. **Guest mode** (Rob's call): without signing in, progress is
  kept in the browser's local storage. Signing in is optional and keeps
  progress across devices; on sign-in, guest progress is merged into the
  account.
- **A song tree.** A curated set of classic rock and pop songs. Each song
  lists the skills it needs, at several depths (see below). Finishing a song
  can unlock later songs.
- **Song arrangements, from simple to impressive.** Many songs can be played
  several ways, and may have simpler and harder parts. Each song lists its
  arrangements in order of difficulty (e.g. Creep: strummed with simplified
  chords → strummed with full barre chords → the picked part), each with its
  own required skills. A song can appear early in the song tree via its
  simplest arrangement and come back later via a harder one.
- **Song depth levels.** For each song, separate skill sets for:
  1. **Play it** — one entry per arrangement (see above): chords,
     strumming/picking, riffs needed to play along.
  2. **Understand it** — key, progression, why it sounds the way it does.
  3. **Improvise over it** — scales/approaches that fit.
  4. **Write like it** — the reusable ideas, as a songwriting exercise.
  5. **Play it by ear** — ear skills needed to have worked it out yourself.
- **Lessons as code that refers to data.** Lessons are files in the repo that
  compose widgets (tab player, chord diagram, fretboard, ear quiz, …). New
  kinds of lesson are added by adding widgets.

## Non-goals (for this first round)

- **No PDF upload / automatic song analysis.** Songs are researched and
  written up by Claude, from tabs Rob provides or ones found online. Upload
  and analysis can come later, once the tree exists for it to point into.
- **No microphone listening.** The app doesn't check what you play. Ear
  exercises play audio and you answer by tapping. (Added after the first
  round: tab players have a **Listen** mode that mutes the tab, listens
  through the microphone, and marks each note green, blue or red, after an optional sound
  check of the room, tuning and strictness.)
- **No lesson editor UI.** Lessons are edited in the repo.
- **No full lessons beyond the first few levels.** The whole tree is outlined;
  only levels 0–3 get full lessons (see Scope).
- **No multi-user polish** (billing, social, admin) — but nothing should rule
  it out.

## Anti-goals (failure even if it technically works)

- **Reproducing copyrighted tabs or lyrics.** We don't have licences. Song
  pages link to where to read tabs (Ultimate Guitar, published songbooks) and
  to the recording. We may include our own analysis (chord progressions,
  keys, harmony — not copyrightable) and our own exercises using the same
  ideas, but not full transcriptions of the song's parts, and never lyrics.
  **What exercises may include (Rob's call):** the song's real chord
  progression and strumming rhythm, and our own simplified version of the
  song's *core riff* (e.g. the first bar or two of a signature riff). The
  learner is still expected to go to the tab site for the full part.
- **Rote "play these notes" teaching** with no explanation of why.
- **Gating that blocks experienced learners.** Locked skills stay readable;
  the tree guides, it doesn't jail. (A locked skill can only be marked done
  once its prerequisites are — an experienced learner ticks those off first.)
- **A first round that's mostly plumbing.** The point of round one is real
  lessons Rob can use and react to.

## Constraints

- Single developer (Claude) writing both code and lesson content; content is
  the bulk of the work.
- Must work on a laptop and on a tablet on a music stand (responsive web).
- No song licences (see anti-goals).

## Approaches considered

- **A. Lessons as files in the repo + existing tab library (alphaTab) +
  hosted database for progress — chosen.** alphaTab is an open-source
  library that renders tab, plays it with guitar samples, moves a cursor
  through it in time, and supports tempo change and looping. Exercises are
  written in its plain-text format (alphaTex). Fastest route to real lessons.
  Trade-off: the tab's look is limited to what alphaTab supports.
- **B. Same, but a tab player built from scratch** — full control of the look
  (e.g. a moving "note highway") but weeks of sound/timing/drawing work
  before the first lesson. Rejected for now; can replace the tab widget later
  without touching lessons.
- **C. Lessons in a database with an editor UI** — matters once non-developers
  write lessons; not the case yet. Rejected for now.

Rob picked A: "start with the existing tab library and see how well that
works. We can always revisit this." He's happy with lessons in the repo, and
expects an increasing number of widgets with lessons written as code that
refers to data.

## How it's built

### Stack (Claude's call)

- **Next.js (App Router) + TypeScript + Tailwind**, deployed on **Vercel**.
- **Lessons in MDX**: markdown with embedded React widgets — this is "lessons
  as code that refers to data". Lesson metadata lives in frontmatter.
- **alphaTab** (`@coderline/alphatab`) for tab rendering and playback.
- **Neon Postgres** for user accounts and progress (Rob already uses Neon
  and Vercel). Drizzle ORM and migrations (Claude's call).
- **Sign-in by emailed PIN:** the learner enters their email, receives a
  short numeric code via **Resend**, and types it in. Implemented with Better
  Auth's email-OTP plugin, or a small hand-rolled equivalent (Claude's call).
- **Local first, then the web.** Round-one feedback happens on Rob's laptop
  (local Postgres or a Neon dev branch; without a Resend key, the PIN is
  printed to the server log). Deploying to Vercel + Neon + Resend follows,
  using keys Rob provides; this must not block building the rest.
- **Vitest** for logic and content validation; **Playwright** for a smoke test
  of the main flows.

### Content model

```
content/
  skills/<area>/<skill-id>.mdx     # one lesson per skill
  songs/<song-id>.mdx              # one song write-up per song
  exercises/<name>.alphatex        # longer exercises, referenced by lessons
```

**Skill frontmatter:**

```yaml
id: open-chord-em
title: The E minor chord
level: 1                 # rough difficulty band, used for layout and "first few levels"
area: chords             # chords | rhythm | technique | lead | ear | theory | creativity | foundations
summary: Your first chord — two fingers, all six strings.
requires: [reading-chord-diagrams, fretting-a-note]
outline: false           # true = in the tree but lesson not written yet
videos:                  # optional external explanations
  - { title: "...", url: "https://youtube.com/..." }
```

**Song frontmatter:**

```yaml
id: zombie
title: Zombie
artist: The Cranberries
key: E minor
unlocksAfter: []         # song-tree edges: songs that should come first
arrangements:            # "Play it" depth, easiest first
  - id: basic-strum
    title: Strummed open chords
    requires: [open-chord-em, open-chord-c, open-chord-g, open-chord-d, strum-eighths]
    tabs:    [{ label: "Ultimate Guitar", url: "..." }]  # tabs playable with just these skills
  - id: full
    title: Album voicings with the picked verse
    requires: [cmaj7-g6-voicings, picking-chord-notes]   # illustrative ids
    tabs:    [{ label: "Ultimate Guitar", url: "..." }]
depths:
  understand: [minor-keys, i-vi-iii-vii]          # illustrative ids
  improvise:  [minor-pentatonic-box-1]
  write:      [writing-with-a-four-chord-loop]
  byEar:      [hearing-major-vs-minor, hearing-the-bass-note]
links:
  recording: { label: "YouTube", url: "..." }
```

**Skills are general, not song-specific (Claude's call).** Song depth lists
point at shared skills in the tree (e.g. "borrowed chords", not "Creep's
chords"). What is particular to one song — its progression, why it sounds
the way it does, how to approach writing something like it — goes in the
song page's own write-up. This keeps the tree at its planned size.

**Song progress is marked by hand, guided by skills (Claude's call).** A song
page shows, for each arrangement and depth, how many of its skills you've
done. Separately, you mark "I can do this" on an arrangement or depth, like
marking a skill done — knowing the skills doesn't mean you've practised the
song. A song's `unlocksAfter` links are satisfied when the earlier song's
simplest arrangement is marked done.

**Song accuracy (Claude's call).** Each song write-up is cross-checked
against several sources (official/verified chord sheets, well-rated tabs,
lesson videos), noting capo and tuning, and flags anything uncertain. Rob
reviews round-one songs against the recording as part of his feedback.

Song bodies contain our own analysis and our own exercises (e.g. the
progression played as a strum pattern), never the song's actual parts or
lyrics.

### Widgets (first set)

- **`<TabPlayer>`** — alphaTab with play/pause, tempo slider, loop, count-in /
  metronome, moving cursor. Takes inline alphaTex or an exercise file.
- **`<ChordDiagram>`** — a chord box from a compact spec (e.g. `x32010`, with
  finger numbers), with a "hear it" button.
- **`<Fretboard>`** — the neck with highlighted notes/shapes (scales, chord
  tones, note names), optionally labelled by interval.
- **`<StrumPattern>`** — down/up arrows on a beat grid, playable with a
  metronome.
- **`<EarQuiz>`** — plays a randomised sound (interval, chord quality, chord
  change), learner taps an answer, gets a score for the session.
- **`<ChangeTimer>`** — "one-minute changes": counts how many clean switches
  between two chords you make in a minute; learner enters the count, app
  remembers their best.
- **`<YouTube>`** — embedded external video.
- **`<Callout>`** — tips and "why this matters" boxes.

Audio for diagrams, strum patterns and ear quizzes should reuse alphaTab's
synthesiser and soundfont where practical (one sound engine for the app).

### Screens

- **Home** — "continue where you left off", next available skills, current
  song targets.
- **Skill tree** — a list of skills grouped by level, in an order you could
  learn them in (a skill never comes before one it needs), coloured by state
  (done / available / locked / outline-only), filterable by area. A
  locked skill says "Locked" and lists the prerequisites still to do.
  Choosing a song target (and depth) lists the path to it.
- **Skill page** — the lesson, prerequisite links, "Mark as done" button.
  On a locked skill the lesson is still readable, but the button is disabled
  and the page lists the prerequisites to mark done first.
- **Song tree / song list** — songs with progress per depth level.
- **Song page** — analysis, the depth levels with their skill checklists,
  external tab and recording links, "set as my target".
- **Sign in** — email, then the emailed PIN. Optional: everything works as a
  guest, with progress in local storage, merged into the account on sign-in.

### Progress data

`skill_progress(user_id, skill_id, done_at)`; all progress reads and
writes go through server code that scopes queries to the signed-in user. Song targets: `song_targets(user_id,
song_id, depth)`. Hand-marked song progress: `song_progress(user_id, song_id,
part, done_at)`, where `part` is an arrangement id or a depth name. Best scores for ChangeTimer/EarQuiz:
`exercise_scores(user_id, exercise_key, best, updated_at)`. Skill states
(available / locked) are computed from the tree plus done skills, not stored.

### Content validation (runs in tests)

- Every `requires`, song depth skill, and song `unlocksAfter` id exists.
- The skill tree and song tree have no cycles.
- Every non-outline skill has a body; every alphaTex snippet parses.

## Scope of round one

1. **The app** — all screens and widgets above, sign-in, progress.
2. **The whole tree as an outline** — every skill from level 0 to the top,
   with title, area, level, one-line summary and prerequisites
   (`outline: true`), roughly 100–150 skills.
3. **Full lessons for levels 0–3** — roughly 30–40 skills.
4. **Full song pages** for the songs these levels reach; later songs as
   outline entries.

Rob reviews this before further levels are written.

### Proposed levels 0–3 (Claude's call, for Rob to react to)

- **Level 0 — Foundations:** parts of the guitar and how to hold it; tuning
  (linking to tuner apps); reading chord diagrams; reading tab; fretting a
  clean note; picking single strings; counting beats in 4/4.
- **Level 1 — First chords and strumming:** Em, Am, E, A, D, G, C; switching
  chords (one-minute changes); quarter-note then down-up eighth-note strumming;
  ear: hearing major vs minor. Songs: *Zombie* (Em–C–G–D), plus easy famous
  songs such as *Knockin' on Heaven's Door* or *Horse with No Name*.
- **Level 2 — Patterns, keys and progressions:** common strum patterns; what
  a key is; I–IV–V and I–V–vi–IV; a simplified F; first single-note riffs on
  the low strings; ear: hearing when the chord changes and to which. Songs:
  Beatles — e.g. *Love Me Do* / *Twist and Shout* (I–IV–V), *Let It Be*
  (I–V–vi–IV with F).
- **Level 3 — Barre chords, picking chords and borrowed chords:** E-shape and
  A-shape barre chords; picking a chord's notes one at a time (arpeggios);
  borrowed chords (the major III and minor iv); ear: hearing the minor iv.
  Song: *Creep* (G–B–C–Cm: I–III–IV–iv).

### Outline for higher levels (rough)

Lead basics (minor pentatonic box 1, hammer-ons, pull-offs, slides, bends,
vibrato); double stops and funk rhythm with 16th-note strumming and muting
(Red Hot Chili Peppers: *Californication*, *Scar Tissue*, later *Under the
Bridge*); pentatonic across the neck; CAGED and triads up the neck; the major
scale and modes; soloing over progressions and targeting chord tones;
advanced lead (*Sweet Child O' Mine*); more Cranberries (*Linger*, *Dreams*)
and Beatles; interval and progression recognition; transcribing by ear;
songwriting in a style.

## Left to the builder

- Exact skill list, ids, levels and prerequisites within the shape above.
- Which specific songs fill each level beyond those Rob named, chosen for
  fame and fit.
- Choosing YouTube videos (well-known, clear teachers).
- Graph layout library, styling, and visual design details.
- How alphaTab is wrapped (one instance per player, lazy loading, soundfont
  hosting).
