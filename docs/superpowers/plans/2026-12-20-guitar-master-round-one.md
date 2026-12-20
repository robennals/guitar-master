# Guitar Master Round One Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working web app (skill tree, song tree, lessons with interactive widgets, emailed-PIN sign-in, saved progress) plus the whole tree outlined and full lessons for levels 0–3.

**Architecture (updated for guest mode):** progress is a `ProgressSnapshot` held by a client `ProgressProvider`; guests persist it in localStorage, signed-in learners via server actions, merged on first sign-in. Pages compute tree state client-side from content metadata + the snapshot.

**Architecture:** Next.js App Router app. Lessons and songs are MDX files under `content/`, loaded and validated at build time by a typed loader; pure functions compute tree state from the content plus the user's done set. Progress lives in Postgres via Drizzle (local Postgres in dev, Neon in production, PGlite in tests); Better Auth's email-OTP plugin handles sign-in, sending PINs with Resend (or logging them when no key is set). Widgets are client components registered in one MDX component map; alphaTab is the single sound engine.

**Tech Stack:** pnpm, Next.js 16, React, TypeScript, Tailwind 4, next-mdx-remote 6 (`/rsc`), gray-matter, zod, @coderline/alphatab 1.9, @xyflow/react + @dagrejs/dagre, drizzle-orm + drizzle-kit, pg, @electric-sql/pglite (tests), better-auth 1.7 (emailOTP plugin), resend, vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-guitar-master-design.md`

## Global Constraints

- Never include song lyrics or full transcriptions of a song's parts. Allowed: the real chord progression and strumming rhythm, and our own simplified version of the song's *core riff*; always link out to tab sites for the full part.
- Lessons start from absolute basics; locked skills stay readable and can be marked done directly.
- The app must work on a laptop and on a tablet (responsive; tap targets ≥ 44px; first "play" tap must start audio on iPad Safari).
- Without `RESEND_API_KEY`, the sign-in PIN is printed to the server log; nothing in local dev needs external accounts.
- Every expensive local command (install, test, build, dev server, Playwright) runs through `heavy run` / `heavy serve` (Rob's machine rule). Never put `heavy` in CI config.
- Commit after each task with the attribution line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Guest progress** — marking done without signing in saves to local storage and survives a reload; signing in afterwards merges it into the account. Tests: Task 6 `importSnapshot merges guest progress into an account`, snapshot tests; Task 8 Playwright guest step.
2. **Content ids that no longer exist** — progress rows for skills that were renamed or removed must be ignored, not crash the tree. Test: Task 3 `skillStates ignores unknown done ids`.
3. **Un-marking a prerequisite** — skills already done stay done (no cascade); they show as done. Test: Task 3 `done skill with undone prerequisite stays done`.
4. **Bad PIN / expired PIN / email case** — wrong code shows an error and lets them retry; `Rob@X.com` and `rob@x.com` are the same account. Test: Task 5 `normalizes email`, Task 8 Playwright wrong-PIN step.
5. **A broken alphaTex snippet in a lesson** — caught by content validation in CI; at runtime the player shows an inline error box instead of breaking the page. Test: Task 4 `validateContent reports alphaTex parse errors`, Task 6 `TabPlayer shows error for invalid tex`.

---

## File Structure

```
content/
  skills/<area>/<id>.mdx          # one lesson per skill (outline-only ones have no body)
  songs/<id>.mdx
docs/content-guide.md             # how to write lessons/songs (for content tasks)
src/
  content/types.ts                # SkillMeta, SongMeta, Arrangement, Depth, Area
  content/schema.ts               # zod schemas for frontmatter
  content/load.ts                 # loadContent(dir) -> { skills, songs }  (server-only, cached)
  content/validate.ts             # validateContent(content) -> string[]
  tree/state.ts                   # skillStates, songPartProgress, pathToTarget, topoOrder, findCycle
  tree/layout.ts                  # dagre layout for the graph view
  music/chords.ts                 # parseChordSpec, chordToAlphaTex
  music/notes.ts                  # note names, intervals, scale positions on the fretboard
  music/ear.ts                    # ear quiz question generation
  db/schema.ts                    # Drizzle tables (auth + progress)
  db/client.ts                    # getDb()
  db/progress.ts                  # progress repository functions
  auth/auth.ts                    # Better Auth server instance
  auth/client.ts                  # Better Auth React client
  auth/send-pin.ts                # sendPin(email, otp)
  app/...                         # routes (Task 8)
  widgets/*.tsx                   # TabPlayer, ChordDiagram, Fretboard, StrumPattern, EarQuiz, ChangeTimer, YouTube, Callout
  widgets/mdx-components.tsx      # the MDX component map
  widgets/synth.ts                # shared alphaTab instance: playTex(tex)
tests/                            # vitest unit tests mirror src/
e2e/smoke.spec.ts                 # Playwright
```

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `vitest.config.ts`, `tests/smoke.test.ts`, `.gitignore`, `.env.example`, `README.md` (modify)

**Interfaces:**
- Produces: scripts `dev`, `build`, `test` (vitest run), `e2e` (playwright), `db:generate`, `db:migrate`; path alias `@/*` → `src/*`.

- [ ] **Step 1:** Create the Next.js app by hand (no interactive generator): App Router, TypeScript strict, Tailwind 4, `src/` dir, pnpm. `.env.example` lists `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, `EMAIL_FROM`.
- [ ] **Step 2:** `heavy run -- pnpm install` (if the sandbox blocks writes inside `node_modules`, rerun with the sandbox disabled per Rob's rule).
- [ ] **Step 3:** `tests/smoke.test.ts`: `expect(1 + 1).toBe(2)`; run `heavy run -- pnpm test` → 1 passed.
- [ ] **Step 4:** `heavy run -- pnpm build` → succeeds. README: how to run locally (Postgres, `.env.local`, `pnpm dev`, PIN appears in server log).
- [ ] **Step 5:** Commit `chore: scaffold Next.js app`.

### Task 2: Content model and loader

**Files:**
- Create: `src/content/types.ts`, `src/content/schema.ts`, `src/content/load.ts`, `tests/content/load.test.ts`, `tests/fixtures/content/skills/foundations/a.mdx`, `.../b.mdx`, `tests/fixtures/content/songs/s.mdx`

**Interfaces:**
- Produces:
  ```ts
  type Area = 'foundations'|'chords'|'rhythm'|'technique'|'lead'|'ear'|'theory'|'creativity'
  type Depth = 'understand'|'improvise'|'write'|'byEar'
  interface SkillMeta { id: string; title: string; level: number; area: Area; summary: string;
    requires: string[]; outline: boolean; videos: {title: string; url: string}[];
    filePath: string; body: string /* raw MDX, '' if outline */ }
  interface Arrangement { id: string; title: string; requires: string[] }
  interface SongMeta { id: string; title: string; artist: string; key: string; level: number;
    unlocksAfter: string[]; arrangements: Arrangement[] /* easiest first, ≥1 */;
    depths: Record<Depth, string[]>; links: { tabs: {label: string; url: string}[];
    recording?: {label: string; url: string} }; filePath: string; body: string }
  interface Content { skills: Map<string, SkillMeta>; songs: Map<string, SongMeta> }
  function loadContent(dir?: string): Content   // default `${process.cwd()}/content`, memoized per dir
  ```
  Song frontmatter adds `level` (where it sits in the song tree). `outline`, `videos`, `requires`, `unlocksAfter` default to false/[]; missing depths default to [].

- [ ] **Step 1: Failing tests** in `tests/content/load.test.ts`:
  - `loads skills with defaults`: fixture `a` (no requires) → `skills.get('a').requires` equals `[]`, `outline` false, `body` contains its markdown.
  - `loads songs`: `songs.get('s').arrangements[0].id === 'basic'`, `depths.write` equals `[]`.
  - `rejects bad frontmatter with file path in message`: loading a dir with a skill missing `title` throws an error whose message includes the file name.
  - `rejects duplicate ids`: two files with the same id → throws naming both paths.
- [ ] **Step 2:** Run `heavy run -- pnpm vitest run tests/content` → FAIL (module missing).
- [ ] **Step 3:** Implement with gray-matter + zod; walk `skills/**.mdx` and `songs/*.mdx`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: content model and loader`.

### Task 3: Tree logic

**Files:**
- Create: `src/tree/state.ts`, `tests/tree/state.test.ts`

**Interfaces:**
- Consumes: `Content`, `SkillMeta`, `SongMeta` (Task 2).
- Produces:
  ```ts
  type SkillState = 'done'|'available'|'locked'
  function skillStates(c: Content, done: Set<string>): Map<string, SkillState>
  function findCycle(edges: Map<string, string[]>): string[] | null   // returns the ids in the cycle
  function topoOrder(c: Content, ids: string[]): string[]             // ids + all their unmet ancestors, prerequisites first
  function pathToTarget(c: Content, done: Set<string>, songId: string,
                        part: { arrangement: string } | { depth: Depth }): string[]  // not-done skills in order
  function songPartProgress(c: Content, done: Set<string>, required: string[]): { done: number; total: number }
  function songStates(c: Content, songDone: Set<string> /* `${songId}:${part}` */): Map<string, 'done'|'available'|'locked'>
  ```
  Rules: a skill is `available` when every `requires` id is done (or it has none); `done` wins over everything. A song is `done` when its first arrangement is marked done; `available` when every `unlocksAfter` song is done; otherwise `locked`. Outline status is read from `SkillMeta.outline`, not a state.

- [ ] **Step 1: Failing tests** (build a small in-memory `Content` helper in the test):
  - `root skill is available`; `skill with undone prereq is locked`; `skill with all prereqs done is available`.
  - `done skill with undone prerequisite stays done` (Review Focus 3).
  - `skillStates ignores unknown done ids` — done contains `'gone'` → no throw, result has no `'gone'` key (Review Focus 2).
  - `findCycle` returns `['a','b','a']`-style path for a→b→a, `null` for a DAG.
  - `pathToTarget` for song with arrangement requiring `c` where c→b→a and a is done → `['b','c']`.
  - `songStates`: song with `unlocksAfter: ['s1']` is locked until `'s1:basic'` (s1's first arrangement id) is in songDone.
- [ ] **Step 2:** Run `heavy run -- pnpm vitest run tests/tree` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: tree state logic`.

### Task 4: Content validation

**Files:**
- Create: `src/content/validate.ts`, `tests/content/validate.test.ts`, `tests/content/real-content.test.ts`, `content/skills/foundations/holding-the-guitar.mdx` (one real placeholder lesson so the real-content test has input)

**Interfaces:**
- Consumes: `Content`, `findCycle`.
- Produces: `function validateContent(c: Content): string[]` — human-readable error strings, empty when valid.
  Checks: every skill `requires`, song arrangement `requires`, song depth id and song `unlocksAfter` id exists; no cycle in skills or songs; non-outline skill has non-empty body; outline skill has empty body; every `<TabPlayer tex="...">` and fenced ` ```alphatex ` block in any body parses with alphaTab's `AlphaTexImporter` (`importer.initFromString(tex, new Settings()); importer.readScore()`). Copyright compliance is a review concern, not a test.
- [ ] **Step 1: Failing tests:** `reports missing prerequisite id` (message names skill and missing id); `reports cycle`; `reports outline skill with body`; `validateContent reports alphaTex parse errors` (Review Focus 5) — body with `<TabPlayer tex="this is not tex {{" />` yields an error naming the skill. `real-content.test.ts`: `validateContent(loadContent())` equals `[]`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Extract `tex` attributes with a regex over the MDX source (`tex=\{?["`]...["`]\}?` including template literals) and fenced alphatex blocks.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: content validation`.

### Task 5: Database, auth and PIN sign-in

**Files:**
- Create: `src/db/schema.ts`, `src/db/client.ts`, `drizzle.config.ts`, `drizzle/` (generated), `src/auth/auth.ts`, `src/auth/client.ts`, `src/auth/send-pin.ts`, `src/app/api/auth/[...all]/route.ts`, `src/app/sign-in/page.tsx`, `tests/auth/send-pin.test.ts`, `tests/helpers/test-db.ts`

**Interfaces:**
- Produces:
  - Tables: Better Auth's `user`, `session`, `account`, `verification` (generate via `@better-auth/cli generate` into `src/db/schema.ts`), plus
    `skill_progress(user_id text fk, skill_id text, done_at timestamptz, pk(user_id, skill_id))`,
    `song_progress(user_id, song_id, part text, done_at, pk(user_id, song_id, part))` — `part` is an arrangement id or depth name,
    `song_targets(user_id, song_id, part, created_at, pk(user_id, song_id, part))`,
    `exercise_scores(user_id, exercise_key text, best integer, updated_at, pk(user_id, exercise_key))`.
  - `getDb(): NodePgDatabase<typeof schema>` (pg Pool from `DATABASE_URL`).
  - `auth` (better-auth, drizzle adapter, `emailOTP({ otpLength: 6, expiresIn: 600, sendVerificationOTP: ({email, otp}) => sendPin(email, otp) })`, `nextCookies()` plugin) and `getSessionUser(): Promise<{id: string; email: string} | null>` reading headers in server components/actions.
  - `sendPin(email: string, otp: string, opts?: {apiKey?: string; from?: string; log?: (m: string) => void}): Promise<void>` — Resend when an API key is present, else logs `PIN for <email>: <otp>`.
  - `createTestDb(): Promise<PgliteDatabase<typeof schema>>` applying `drizzle/` migrations to an in-memory PGlite.
  - Sign-in page `/sign-in?next=<path>`: email field → "Send PIN" (`authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' })`) → 6-digit field → `authClient.signIn.emailOtp({ email, otp })` → redirect to `next` (only same-origin relative paths; else `/`). Wrong PIN shows "That code didn't match — check it or send a new one." and keeps the field editable.

- [ ] **Step 1: Failing tests** `send-pin.test.ts`: `logs PIN when no api key` (log called with string containing the otp and email); `sends via Resend when key present` (inject a fake fetch/Resend client; assert `to`, `subject` "Your Guitar Master sign-in code", body contains otp); `normalizes email` — sign-in helper `normalizeEmail(' Rob@X.com ') === 'rob@x.com'` exported from `src/auth/send-pin.ts` and used before every auth client call (Review Focus 4).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; generate the Drizzle migration (`pnpm db:generate`). **Step 4:** Run → PASS.
- [ ] **Step 5:** Local check: create a local database (`createdb guitar_master`), `pnpm db:migrate`, `heavy serve -- pnpm dev`, sign in at `/sign-in`, PIN appears in the server log, session cookie set.
- [ ] **Step 6:** Commit `feat: database schema and emailed-PIN sign-in`.

### Task 6: Progress repository and server actions

**Files:**
- Create: `src/db/progress.ts`, `src/app/actions/progress.ts`, `tests/db/progress.test.ts`

**Interfaces:**
- Consumes: schema, `createTestDb`, `getSessionUser`.
- Produces (repository, all take `db` first for testability):
  ```ts
  getDoneSkills(db, userId): Promise<Set<string>>
  setSkillDone(db, userId, skillId, done: boolean): Promise<void>
  getSongDone(db, userId): Promise<Set<string>>        // `${songId}:${part}`
  setSongPartDone(db, userId, songId, part, done: boolean): Promise<void>
  getTargets(db, userId): Promise<{songId: string; part: string}[]>
  setTarget(db, userId, songId, part, on: boolean): Promise<void>
  getBestScore(db, userId, key): Promise<number | null>
  recordScore(db, userId, key, score: number): Promise<number>   // returns new best; only raises
  ```
  Server actions in `src/app/actions/progress.ts` wrap these with `getSessionUser()`; when signed out they return `{ ok: false, reason: 'signed-out' }`, else `{ ok: true }` and `revalidatePath` the affected pages.
- [ ] **Step 1: Failing tests** against `createTestDb()`: mark/unmark skill round-trip; marking twice is idempotent; users don't see each other's progress; `recordScore` keeps the max (10 then 7 → best 10).
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat: progress storage`.

### Task 7: Widgets

**Files:**
- Create: `src/widgets/synth.ts`, `src/widgets/TabPlayer.tsx`, `ChordDiagram.tsx`, `Fretboard.tsx`, `StrumPattern.tsx`, `EarQuiz.tsx`, `ChangeTimer.tsx`, `YouTube.tsx`, `Callout.tsx`, `mdx-components.tsx`; `src/music/chords.ts`, `src/music/notes.ts`, `src/music/ear.ts`; `public/alphatab/` (font + `sonivox.sf2` copied from the package by a `postinstall` script `scripts/copy-alphatab-assets.mjs`); `src/app/dev/widgets/page.tsx` (a gallery page showing every widget, for manual checks); tests `tests/music/*.test.ts`

**Interfaces:**
- Produces (MDX props — the content guide documents these verbatim):
  - `<TabPlayer tex={string} tempo?={number} loop?={boolean} title?={string} />` — alphaTab `AlphaTabApi` with `core.fontDirectory='/alphatab/font/'`, `player.soundFont='/alphatab/soundfont/sonivox.sf2'`, `player.enablePlayer=true`, cursor on; controls: play/pause, tempo slider 40–200% (`api.playbackSpeed`), loop toggle (`api.isLooping`), metronome toggle (`api.metronomeVolume`), count-in toggle (`api.countInVolume`). Loaded with `next/dynamic` `ssr:false`. On alphaTex error renders `<div role="alert">` with the parser message (Review Focus 5; test `TabPlayer shows error for invalid tex` checks the pure helper `checkTex(tex): string | null` from `src/widgets/synth.ts`).
  - `playTex(tex: string): Promise<void>` / `stopAll()` — one hidden shared `AlphaTabApi` used by every other widget's "hear it" button; starting playback always happens inside the click handler (iPad).
  - `<ChordDiagram name="Em" frets="022000" fingers?="023000" barre?={number} />`; `parseChordSpec(frets, fingers?) -> { strings: (number|'x')[]; fingers: (number|null)[]; baseFret: number }` (two-digit frets written as `x-x-10-10-10-x`), `chordToAlphaTex(spec, {strum: 'down'|'arpeggio'}) -> string`.
  - `<Fretboard notes="E:0,A:2" | scale="A minor pentatonic" position?={5} labels?="names"|"intervals"|"none" frets?={12} />`; `notesOnFretboard(scale: string, root: string, fromFret, toFret) -> {string: number; fret: number; interval: string; name: string}[]`.
  - `<StrumPattern pattern="D-DU-UDU" tempo?={80} chord?="G" />` — 8 eighth-note slots, `D`/`U`/`-`; plays via `playTex` as a looping one-bar strum.
  - `<EarQuiz kind="chord-quality"|"interval"|"chord-change" options={string[]} rounds?={10} scoreKey={string} />`; `makeQuestion(kind, options, rng) -> { tex: string; answer: string }`. Saves best via `recordScore` action when signed in.
  - `<ChangeTimer from="Em" to="C" scoreKey={string} />` — 60s countdown, learner types count, best saved.
  - `<YouTube id="..." title="..." />`, `<Callout kind="tip"|"why"|"warning">`.
- [ ] **Step 1: Failing tests:** `parseChordSpec('x32010')` → strings `['x',3,2,0,1,0]`; `parseChordSpec('x-x-10-10-10-x')` baseFret 10; `chordToAlphaTex` output parses with `checkTex` → null; `notesOnFretboard('minor pentatonic','A',5,8)` contains `{string: 6, fret: 5, name: 'A', interval: '1'}` and exactly 12 notes; `makeQuestion('chord-quality', ['major','minor'], seededRng)` returns a parseable tex and an answer from options; `checkTex('not tex {{')` returns a non-null message.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Manual check at `/dev/widgets` in the browser (Playwright screenshot): tab renders, play moves the cursor and makes sound, chord "hear it" works.
- [ ] **Step 6:** Commit `feat: lesson widgets`.

### Task 8: Pages

**Files:**
- Create: `src/app/layout.tsx` (nav: Home, Skills, Songs, Sign in/out), `src/app/page.tsx` (Home), `src/app/skills/page.tsx` (graph + list toggle, area filter, target highlight via `?target=song:part`), `src/app/skills/[id]/page.tsx`, `src/app/songs/page.tsx`, `src/app/songs/[id]/page.tsx`, `src/components/SkillGraph.tsx`, `src/components/MarkDoneButton.tsx`, `src/components/SongPartChecklist.tsx`, `src/tree/layout.ts`, `src/lib/mdx.tsx` (`renderMdx(body)` using `next-mdx-remote/rsc` `compileMDX` with the widget map), `e2e/smoke.spec.ts`, `playwright.config.ts`

**Interfaces:**
- Consumes: everything above.
- Behaviour:
  - Skill page: title, area/level badges, prerequisites as links with their state, lesson body, videos, "Mark as done"/"Done ✓ (undo)". If locked, a note "Prerequisites not done yet — you can still mark this done if you already know it." Outline skills show the summary and "Lesson coming soon".
  - Mark done works for guests (local storage, via `useProgress().apply`); a small "Guest — sign in to keep progress across devices" note sits in the nav (Review Focus 1).
  - Skill tree graph: nodes coloured done / available / locked, dashed border for outline; dagre top-to-bottom; click → skill page. List view: grouped by level then area.
  - Song page: key, level, "Arrangements" (easiest first) each with skill checklist `x/y skills done`, "I can play this" toggle and "Show path" (links to `/skills?target=<song>:<arrangement>`), then Understand / Improvise / Write / By ear the same way; body (analysis); tab + recording links.
  - Songs page: songs grouped by level, coloured by `songStates`, each with arrangement progress; locked songs say which songs come first.
  - Home: next available skills (up to 5, lowest level first, outline excluded), targets with progress, "continue" = most recently done skill's first available dependent.
- [ ] **Step 1:** `e2e/smoke.spec.ts` (failing): open `/skills`, see "Holding the guitar"; open a skill as a guest, click Mark as done → "Done ✓", reload → still done; go to `/sign-in?next=<skill>`; enter email, type wrong PIN `000000` → error text visible; fetch the real PIN from `/api/test/last-pin?email=` (a route that exists only when `E2E=1` and `NODE_ENV !== 'production'`, backed by `sendPin`'s logging mode remembering the last PIN per email); sign in → back on the skill page → still "Done ✓" (guest progress merged); clear local storage and reload → still done (now from the account).
- [ ] **Step 2:** `heavy run -- pnpm e2e` → FAIL. **Step 3:** Implement. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `feat: app pages`.

### Task 9: Content guide and whole-tree outline

**Files:**
- Create: `docs/content-guide.md`; `content/skills/**/<id>.mdx` with `outline: true` for every skill from level 0 to the top (~100–150); `content/songs/<id>.mdx` outline entries (frontmatter only, `body` empty) for the later songs.

- [ ] **Step 1:** Write `docs/content-guide.md`: frontmatter fields, widget props (copy from Task 7), alphaTex conventions (tuning default, `\tempo`, one bar per line, tested with `checkTex`), lesson shape (What & why → How → Exercises → Check yourself: "you're done when…" criteria), song page shape (Overview, Key & progression in Roman numerals, Why it sounds like this, Arrangements, Improvise / Write / By ear notes, Links), and the copyright rules from Global Constraints.
- [ ] **Step 2:** Write the outline: areas foundations, chords, rhythm, technique, lead, ear, theory, creativity; levels 0–3 as in the spec, levels 4+ per the spec's "Outline for higher levels" (pentatonic, legato/bends/vibrato, double stops, 16th funk + muting, CAGED, triads, major scale & modes, chord-tone soloing, interval/progression recognition, transcribing, songwriting). Songs: Zombie, Knockin' on Heaven's Door, Horse with No Name, Love Me Do, Twist and Shout, Let It Be, Creep (full later), plus outline-only Californication, Scar Tissue, Under the Bridge, Sweet Child O' Mine, Linger, Dreams, Come Together, Wonderwall, and others that fit.
- [ ] **Step 3:** `heavy run -- pnpm test` → real-content validation passes.
- [ ] **Step 4:** Commit `content: content guide and full tree outline`.

### Tasks 10–13: Full lessons for levels 0, 1, 2, 3

One task per level; independent of each other once Task 9 is done (can run in parallel). Each:

**Files:** fill bodies of that level's `content/skills/**.mdx` (set `outline: false`) and that level's songs in `content/songs/`.

- [ ] **Step 1:** Research each song from several sources (official/verified chord sheets, well-rated tabs, lesson videos); note capo/tuning; record uncertain points in a `<Callout kind="warning">` "Check against the recording". Find 0–2 good YouTube lessons per skill (well-known teachers, e.g. JustinGuitar, Marty Music, Andy Guitar) and verify each URL resolves.
- [ ] **Step 2:** Write the lessons per `docs/content-guide.md`, every lesson with at least one exercise widget and a "you're done when…" check.
- [ ] **Step 3:** `heavy run -- pnpm test` → content validation passes (alphaTex parses, ids exist).
- [ ] **Step 4:** Spot-check three lessons in the browser (render + playback).
- [ ] **Step 5:** Commit `content: level N lessons`.

Levels: 10 = Level 0 Foundations; 11 = Level 1 (Em Am E A D G C, changes, strumming, major vs minor; songs Zombie, Knockin' on Heaven's Door, Horse with No Name); 12 = Level 2 (strum patterns, keys, I–IV–V, I–V–vi–IV, simplified F, low-string riffs, hearing changes; songs Love Me Do, Twist and Shout, Let It Be); 13 = Level 3 (E-shape and A-shape barres, arpeggios, borrowed chords III and iv, hearing the minor iv; song Creep with arrangements: simplified strum → full barre strum → picked arpeggios).

### Task 14: Deployment readiness

**Files:** `vercel.json` (only if needed), `README.md` (deploy section), `scripts/migrate.mjs`

- [ ] **Step 1:** `pnpm build` passes with production env shape; migrations run against a `DATABASE_URL` by `pnpm db:migrate`.
- [ ] **Step 2:** README deploy steps: create Neon DB, set env vars in Vercel (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, `EMAIL_FROM`), verify Resend sending domain, run migrations, deploy.
- [ ] **Step 3:** Commit `docs: deployment steps`. (The actual deploy waits for Rob's keys — not part of round one.)
