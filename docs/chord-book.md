# Chord book

The chord book (`/chords`) lets you look up any of 204 chords — 12 roots × 17
chord types — and see every way to play it, easiest first, plus chords that can
stand in for it.

- **Data lives in code, not MDX:** `src/chords/`. `theory.ts` defines roots,
  chord types, note spelling and name parsing; `voicings.ts` holds the shapes;
  `book.ts` assembles the book and works out substitutes and capo options.
- **Two sources of shapes:** hand-picked `OPEN_VOICINGS` (open chords and
  well-known easy versions, listed first on each page) and movable `TEMPLATES`
  (E-shape and A-shape barres, D-shape four-string chords, small barres, power
  chords) placed at every root. A template is written as fret offsets from
  where the root falls on its anchor string.
- **Every shape is checked by music theory:** `tests/chords/book.test.ts` works
  out the notes each shape sounds in standard tuning and fails if any note is
  outside the chord or any note other than the 5th is missing. It also checks
  that each shape fits a four-fret chord box, has a finger on every fretted
  string, and that every linked lesson exists. Add a shape, run `pnpm test`.
- **Difficulty is a score, not a label you set:** one point per finger, extra
  for a barre (more the more strings it covers) and for a wide stretch. 3 or
  less is Easy, 5 or less Medium, the rest Hard.
- **Substitutes come from rules:** `RULES` in `book.ts` lists, per chord type,
  simpler chords (drop a note), richer ones (add a note) and swaps that share
  notes (relative minor or major, the tritone substitute, the diminished chord
  for a 7). Chords with exactly the same notes (Am7 and C6) are found
  automatically. When a chord has no easy shape, the page also suggests easy
  open shapes to play with a capo.
