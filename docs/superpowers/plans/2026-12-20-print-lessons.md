# Printable Lessons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Print button on every written lesson. It opens a print layout made of an explanation (ending with a "Use the app for" box and a QR code) and a practice sheet on a new page, printed or saved as a PDF through the browser.

**Architecture:**
- **Pure functions** read a lesson's MDX source and pick out the practice-sheet items and the interactive items.
- **The print page** at `/skills/[id]/print` renders the lesson twice:
  - the explanation, with print versions of the widgets
  - the practice sheet, from the extracted source
- **A print stylesheet** handles page breaks and hides the controls.

**Tech Stack:**
- Next.js 16.5 App Router, next-mdx-remote 6
- unified + remark-parse + remark-mdx + remark-gfm (already installed through MDX), for reading the source
- alphaTab, for drawing tab
- `qrcode`, for an SVG QR code made on the server

**Spec:** docs/superpowers/specs/2026-12-20-print-lessons-design.md

## Global Constraints

- **Wrap expensive commands:** `heavy run -- …`, for example `heavy run -- pnpm test`.
- **No print versions of chord diagrams, strum patterns or fretboards.** They keep their screen drawing. Only their "Hear it" buttons are hidden.
- **Outline-only skills** get no Print button, and their print route returns 404.
- **The extraction functions are pure,** with no React and no I/O, so they're unit-tested.

## Review Focus

1. **A widget nested inside another,** such as a `ChordDiagram` inside a `ChordRow`, or a `TabPlayer` inside a `Callout`, is collected once at its top-level element, never twice. Test: Task 1, `collects ChordRow once, not its diagrams`.
2. **A lesson with no practice items** apart from its check callout still gets a sheet with that checklist, and no empty headings. Test: Task 1, `drops headings with nothing under them`.
3. **Tab that's off-screen when the page loads** is still drawn before printing. Test: Task 3 e2e, which counts drawn tabs against tab exercises.
4. **A `<PracticeSheet>` override** replaces the automatic sheet and shows nothing on the screen lesson. Test: Task 1, `uses a PracticeSheet block when present`; Task 2, mdx-compiles.
5. **Every real lesson** produces practice-sheet source that compiles as MDX. Test: Task 1, real-content test.

---

### Task 1: Extract practice-sheet source and app-only items

**Files:**
- Create: `src/print/lesson-parts.ts`
- Test: `tests/print/lesson-parts.test.ts`
- Modify: `tests/content/mdx-compiles.test.ts` (add the real-content case)

**Interfaces:**
- Produces:
  - `practiceSheetSource(body: string): string`: MDX made of headings (`##`/`###`, as in the source) and the original source text of each collected element.
  - `appOnlyItems(body: string): AppItem[]`, with `AppItem = { kind: 'listen' | 'ear' | 'timer' | 'video'; label: string }`.

- [ ] **Step 1: Write failing tests**
  - `collects tab, chords, strums and fretboards under their headings, in order`: the output for a body with `## A`, a TabPlayer, `## B`, a ChordRow and a StrumPattern is `## A\n\n<TabPlayer …/>\n\n## B\n\n<ChordRow>…</ChordRow>\n\n<StrumPattern …/>`, with each element's source copied exactly.
  - `collects ChordRow once, not its diagrams`.
  - `includes the check callout last and leaves other callouts out`.
  - `drops headings with nothing under them`.
  - `uses a PracticeSheet block when present`: the output is the block's inner source only.
  - `appOnlyItems lists players, ear quizzes, timers and videos`:
    - a TabPlayer titled "X" gives `{kind:'listen', label:'X'}`; an untitled one gives "Listen and play along"
    - EarQuiz gives `{kind:'ear'}`
    - ChangeTimer from="Em" to="C" gives the label "Chord-change timer: Em → C"
    - YouTube gives its title
  - Real content: for every written lesson, `practiceSheetSource` contains `kind="check"`, and the output compiles with `compileMDX` using the print components.
- [ ] **Step 2: Run** `heavy run -- pnpm vitest run tests/print`. Expected: FAIL, because the module is missing.
- [ ] **Step 3: Implement.** Parse with `unified().use(remarkParse).use(remarkMdx).use(remarkGfm).parse(body)`. Walk only the root's children (and a `PracticeSheet` element's children when it exists). Slice `body` using each node's `position.start.offset` and `end.offset`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(print): pick practice-sheet items and app-only items from a lesson`.

### Task 2: Print widgets

**Files:**
- Create: `src/print/PrintTab.tsx`, `src/print/AppOnlyNote.tsx`, `src/print/print-components.tsx`
- Modify:
  - `src/widgets/alphatab.ts`: `createApi(element, { showTab, playable })`. When `playable` is false: player off, and `core.enableLazyLoading: false`.
  - `src/widgets/HearButton.tsx`: add `data-interactive`.
  - `src/widgets/names.ts` and `mdx-components.tsx`: add `PracticeSheet`, which renders null on screen.
  - `src/lib/mdx.tsx`: `renderMdx(body, components = mdxComponents)`.
- Test: extend `tests/content/mdx-compiles.test.ts` so every lesson compiles with `printComponents`.

**Interfaces:**
- `printComponents` has the same keys as `mdxComponents` (`satisfies Record<WidgetName, unknown>`):
  - TabPlayer → `PrintTab`
  - EarQuiz, ChangeTimer and YouTube → `AppOnlyNote`
  - PracticeSheet → null in the explanation
- `PrintTab` sets `data-print-tab` on its figure, and adds `data-rendered` after alphaTab's `postRenderFinished` event.

- [ ] **Step 1: Write the failing test**, the compile case. Run it. Expected: FAIL, because `printComponents` is missing.
- [ ] **Step 2: Implement** the components.
- [ ] **Step 3: Run** `heavy run -- pnpm test`. Expected: PASS.
- [ ] **Step 4: Commit** `feat(print): print versions of lesson widgets`.

### Task 3: Print page, button, QR code and stylesheet

**Files:**
- Create: `src/app/skills/[id]/print/page.tsx`, `src/print/PrintToolbar.tsx` (client), `src/print/qr.ts`
- Modify: `src/app/skills/[id]/page.tsx` (add a "Print / PDF" link when the skill isn't outline-only), `src/app/globals.css` (`@media print` rules plus `.print-layout` rules), `package.json` (`qrcode`, `@types/qrcode`)
- Test: `e2e/smoke.spec.ts` (extend the existing file)

**Interfaces:**
- `qrSvg(url: string): Promise<string>`, using `QRCode.toString(url, { type: 'svg', margin: 0 })`.
- `PrintToolbar` enables the Print button once the page has no `[data-print-tab]:not([data-rendered])` left. It watches with a MutationObserver and calls `window.print()`.

- [ ] **Step 1: Write the failing e2e test** `lesson prints as explanation plus practice sheet`. Open `/skills/holding-the-guitar`, follow "Print / PDF", and check that:
  - the Print button becomes enabled
  - the number of `[data-print-tab][data-rendered]` equals the number of `[data-print-tab]`, and is at least 1
  - the "Practice sheet" heading and "Use the app for" box are visible
  - no button named Play is on the page
  - with `page.emulateMedia({ media: 'print' })`, the toolbar is hidden
- [ ] **Step 2: Run** `heavy run -- pnpm exec playwright test -g prints`. The dev server on 3107 must be stopped first. Expected: FAIL, because there's no link.
- [ ] **Step 3: Implement** the page:
  - a header (title, area and level, summary)
  - the explanation, rendered with `printComponents`
  - the "Use the app for" box, with the QR code for `${proto}://${host}/skills/${id}` from `headers()`
  - a `<section class="practice-sheet">` with `break-before: page`, rendering `practiceSheetSource(body)` with `printComponents`
- [ ] **Step 4: Run** the e2e test. Expected: PASS. Then look at the printed PDF: `page.pdf()` through `.superpowers/` scripts, for a few lessons.
- [ ] **Step 5: Commit** `feat(print): printable lesson page with practice sheet`.

### Task 4: Docs

- [ ] **Step 1:** Document `<PracticeSheet>` and what goes on the automatic sheet in `docs/content-guide.md`, and add the Print feature to the README.
- [ ] **Step 2:** Run the full suite, the typecheck and the build. Commit `docs: printable lessons`.
