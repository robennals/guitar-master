# Printable lessons — design

**Summary:** every written lesson gets a **Print** button. It opens a print layout of the lesson, which the browser's own Print dialog turns into a PDF or a printout. The printout has two parts: an **explanation** to read sitting down, starting with what to do in the app, and a **practice sheet** to put on a music stand.

## Why

Learners want to practise away from the laptop. Reading the explanation and practising are different moments: you read once, then play many times from a stand. So the two get separate sheets.

## Goals

- **Explanation pages:**
  - the full lesson as on screen: text, chord diagrams, fretboard maps, strum patterns, callouts and tab
  - interactive parts replaced by print-friendly versions
  - starts with a **"Use the app for"** box that lists each interactive part (listen and play along, ear quiz, chord-change timer, videos), with a QR code that opens the lesson on a phone. *(My call during the build: at the end, it often landed alone on its own page; at the top, you also see before reading what you'll need the app for.)*
- **Practice sheet:**
  - starts on a new page, made for a music stand: large, high-contrast, no explanation
  - starts with the lesson's "You're done when…" checklist, so the goal comes first
  - then every tab exercise, chord shape, strum pattern and fretboard map from the lesson, each under the heading it sat under in the lesson, with the short instruction just before it (up to 280 characters)
  - leaves out ear-training exercises marked `listenOnly`, whose tab would give the answer away
  - usually runs to one or two pages; each exercise is kept whole on one page. *(My call: squeezing every sheet onto one page made the type too small, and a music stand holds two pages side by side.)*
- **The browser's Print dialog** makes the PDF; there's no PDF generation on our side.

## Non-goals

- Song pages. Lessons only for now; song pages can reuse the same pieces later.
- A "Download PDF" file made on the server.
- Printing outline-only skills: there's no lesson to print, so they get no Print button.

## Anti-goals

- **Tab cut off or missing.** The screen player only draws tab when it scrolls into view; the print layout must draw every exercise before you print.
- **Paper that pretends to be interactive.** No Play buttons, no "Hear it", no empty video boxes on paper.
- **Rewriting every widget for print.** Print versions reuse the screen widgets' drawing.

## Approaches

**How the PDF is made:**
- **Browser print (chosen).** A print-layout page at `/skills/<id>/print` plus a print stylesheet, printed with the browser's own dialog. It reuses the existing drawing code, and it's free to build and run.
- **Server-generated PDF (rejected).** A hidden browser on Vercel renders the page. Output is identical everywhere, but it's slow, costs money per download, and is awkward to set up on Vercel.
- **PDF library (rejected).** Every widget, including tab, would have to be redrawn in the library's format, and would drift from the screen versions.

**What goes on the practice sheet:**
- **Picked automatically, with a per-lesson override (chosen).** Works for all 48 written lessons today. A lesson can write its own sheet in a `<PracticeSheet>` block, which shows nothing on screen.
- **Hand-written for every lesson (rejected).** Better sheets, but it means editing 48 lessons now and writing one for every new lesson.

## How it works

- **Print button:** the lesson page links to `/skills/<id>/print`. That page shows a small toolbar with **Print / Save as PDF** and **Back to lesson**; the toolbar itself doesn't print.
- **Print versions of widgets:** the print page renders the lesson's MDX with a second set of components:
  - **TabPlayer:** drawn straight away (alphaTab's lazy loading off), with no player and no controls.
  - **ChordDiagram, StrumPattern and Fretboard:** the same drawings, without their "Hear it" buttons.
  - **EarQuiz, ChangeTimer and YouTube:** a short line pointing to the "Use the app for" box.
  - **PracticeSheet:** hidden in the explanation.
  - **A `listenOnly` TabPlayer:** a line pointing to the app, in both parts.
  - **Tab on paper:** no tuning line or loudness marks, and less blank margin.
- **Picking the practice sheet:** a pure function reads the lesson's MDX source.
  - If there's a `<PracticeSheet>` block, it uses that block's contents.
  - Otherwise it collects every top-level `TabPlayer` (except `listenOnly` ones), `ChordRow`, `ChordDiagram`, `StrumPattern` and `Fretboard`, each under the nearest heading above it and with the short paragraph just before it, in lesson order, after the `Callout kind="check"`.
- **The "Use the app for" list:** a pure function over the same source finds each interactive part, using its title or props for the wording.
- **QR code:** an SVG made on the server (the `qrcode` package), pointing at the lesson's full web address. The address comes from the request's host.
- **Ready to print:** the Print button is disabled until every tab on the page has finished drawing.
- **Paper size:** A4 and US Letter both work, using the browser's own paper setting, with page margins set in the print stylesheet.

## Left to the builder

- Exact typography and spacing of the practice sheet, within "large and high-contrast".
- The wording of the pointer lines and the app box.
