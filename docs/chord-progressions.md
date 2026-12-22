# Chord progressions

The chord progressions pages (`/progressions`) list common progressions by musical
style. Each page plays the progression in any key and gives its feel, songs that
use it, progressions that go with it, and lessons that explain it.

- **Data lives in code, not MDX:** `src/progressions/`. `book.ts` holds the styles
  and progressions, `numerals.ts` turns Roman numerals into chords in a key, and
  `guide.ts` lists the lessons under "How to think about progressions".
- **Charts are Roman numerals:** `|` separates bars, and a space separates
  chords that share a bar equally, e.g. `I vi7 | ii7 V7`. In a minor key,
  numerals count along the minor scale, so VI and VII need no flat. In a major
  key, borrowed chords do: `♭VII`.
- **Shapes come from the [chord book](chord-book.md):** each chord uses its
  easiest shape there. Pages spell chords for their key (D♭ in F minor) even
  when the chord book names the same chord differently (C♯).
- **Two kinds of link:** `pairsWith` is for another section of the same song;
  `similar` is for close relatives to swap in. Each link says why, and related
  progressions in the same mode are shown in the current one's default key.
- **Links back are automatic:** a progression that lists a lesson or song appears
  on that lesson's or song's page.
- **Songs need checking by hand:** tests check that linked pages exist and that
  every progression plays in every key, but not that a song really uses it. Check
  a chord sheet first, and use `note` to say which section or what differs.
