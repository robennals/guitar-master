# Audio faults

**Summary:** browsers, iPhones above all, sometimes stop a page's audio without
saying so. The players notice, recover at the next tap on Play, and record an
`audio_fault` event in our [analytics](https://github.com/robennals/analytics),
so faults on real devices can be worked out.

## What the app does about it

- **Notices.** alphaTab moves on only when the browser asks it for more sound, so
  audio that dies freezes the cursor. If a playing player hasn't moved for two
  seconds (`src/widgets/stall-watch.ts`), it's paused and the learner is told to press Play.
- **Recovers.** The next Play makes new audio, from the same place in the tab. If
  that gets stuck too, the message says to reload the page.
- **Has one thing playing at a time.** Starting a tab closes the audio used for
  chords and play-alongs, and playing one of those pauses the tab. Widgets stop when they
  leave the page.

## Turning on the event

The analytics collector drops events that aren't declared. Add this to the
`guitar` site in its `config/analytics.ts`, then run `pnpm run deploy` there:

```ts
events: {
  audio_fault: {
    props: {
      what: "string", where: "string", context: "string", session: "string", detail: "string",
      plays: "number", microphones: "number",
    },
  },
},
```

Until then faults only show in the browser's console, as "Audio fault".

## What's recorded

Never error messages or anything typed: short codes only, along with the page, device and browser the analytics adds to every event.

| Prop | Meaning |
|---|---|
| `what` | `stalled`, `not-ready`, `refused`, `failed`, `mic-failed`, `mic-silent`, or `recovered` (a tab plays again after a fault). Explained in `src/widgets/audio-faults.ts` |
| `where` | `tab`, `snippet` (chords, quizzes, play-alongs) or `microphone` |
| `context` | What the browser said of the audio: `running`, `suspended`, `interrupted`, `closed` or `none` |
| `session` | iOS's audio session type, or `none` elsewhere |
| `detail` | For a stall, `clock-stopped` or `clock-moving`: whether the browser's audio clock had stopped too. Otherwise the kind of error |
| `plays`, `microphones` | How many times Play was pressed, and the microphone opened, since the page loaded |

**Reading them:** `stalled` with `running` and `clock-stopped` is the browser freezing
audio it says is fine. Faults only when `microphones` is above 0 point at Listen; faults
only at high `plays` point at audio not being given back.
