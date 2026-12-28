# Audio faults

**Summary:** browsers, iPhones above all, sometimes stop a page's audio without
saying so. The players notice, recover at the next tap on Play, and record an
`error` event in our [analytics](https://github.com/robennals/analytics),
so faults on real devices can be worked out.

## What the app does about it

- **Notices.** alphaTab moves on only when the browser asks it for more sound, so
  audio that dies freezes the cursor. If a playing player hasn't moved for two
  seconds (`src/widgets/stall-watch.ts`), it's paused and the learner is told to press Play.
- **Recovers.** The next Play makes new audio, from the same place in the tab. If
  that gets stuck too, the message says to reload the page.
- **Has one thing playing at a time.** Starting a tab closes the audio used for
  chords and play-alongs, and playing one of those closes the tab's, along with the
  microphone if Listen was on. The tab keeps its place for the next Play. Widgets stop when
  they leave the page.

## What's recorded

`error` is built into the analytics, for errors of any kind from any app. Audio faults
are the ones with `area` set to `audio`. To record another kind of error, call `trackError`
in `src/lib/analytics.ts` with a different `area`.

Never error messages or anything typed: short codes only, along with the page, device and browser the analytics adds to every event.

| Prop | Meaning for audio |
|---|---|
| `code` | `stalled`, `not-ready`, `refused`, `failed`, `mic-failed`, `mic-silent`, or `recovered` (a tab plays again after a fault). Explained in `src/widgets/audio-faults.ts` |
| `where` | `tab`, `snippet` (chords, quizzes, play-alongs) or `microphone` |
| `detail` | For a stall, `clock-stopped` or `clock-moving`: whether the browser's audio clock had stopped too. Otherwise the kind of error, if known |
| `state` | Three words: what the browser said of the audio (`running`, `suspended`, `interrupted`, `closed` or `none`), iOS's audio session type (`none` elsewhere), and `mic-used` or `no-mic`, for whether the microphone was opened since the page loaded |
| `count` | How many times Play was pressed since the page loaded |

**Reading them:** `stalled` and `clock-stopped`, with a `state` starting `running`, is the
browser freezing audio it says is fine. Faults only with `mic-used` point at Listen; faults
only at a high `count` point at audio not being given back.
