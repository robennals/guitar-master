# Guitar sounds

Tab players and "Hear it" buttons play recordings of real guitars. The learner
picks one of five — steel-string acoustic (the default), classical, and clean,
warm or distorted electric — from the **Guitar** menu on any tab player or
chord progression. The choice applies across the site and is kept in the browser.

- **Files:** `public/guitar-sounds/*.sf3`, 260–560 KB each. Each holds one
  recording every few frets, 2.5–5 seconds long, plus the metronome click.
- **Loading:** a page downloads a sound once (`src/widgets/guitar-sounds.ts`).
  Each player unpacks it only when it first plays, because unpacked it takes
  about 8 MB per player.
- **Licences:** listed in
  [LICENSES.md](../public/guitar-sounds/LICENSES.md). The steel-string
  recordings are MIT; the other guitars are public domain. Don't add GPL
  recordings.

## Rebuilding or adding a sound

1. **Get the originals:** download and unpack into one folder
   [Fluid R3](https://deb.debian.org/debian/pool/main/f/fluid-soundfont/fluid-soundfont_3.1.orig.tar.gz)
   (for the steel-string guitar) and, from
   [FreePats](https://freepats.zenvoid.org), the SF2 versions of
   [Spanish Classical](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html),
   [FSBS Clean #1 and #2 (Jazz), small size](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html)
   and [FSBS Distorted #2](https://freepats.zenvoid.org/ElectricGuitar/distorted-electric-guitar.html).
2. **Build:** `node scripts/build-guitar-sounds.mjs <folder> [sound ids]`. It needs
   ffmpeg with libvorbis. It also levels each recording and corrects its tuning.
3. **For a new sound,** add it to `SOUNDS` in the script and `GUITAR_SOUNDS` in
   `src/widgets/guitar-sounds.ts`.
4. **Check:** `tests/widgets/guitar-sounds.test.ts` plays every sound through
   alphaTab's synthesizer and checks its tuning, loudness and click.
