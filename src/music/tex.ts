import * as alphaTab from '@coderline/alphatab';

/**
 * Effects that belong to a note, so must sit between the string and the duration
 * (`5.3{v}.2`). Written after the duration (`5.3.2{v}`), alphaTab rejects most of them;
 * vibrato and a few others parse, but as whole-beat (whammy-bar) effects, not finger technique.
 */
const NOTE_EFFECTS = new Set(['v', 'h', 'sl', 'ss', 'sib', 'sia', 'sou', 'sod', 'psu', 'psd', 'b', 'lr', 'pm', 'g', 'ac', 'hac']);
/** A brace group right after a note's or chord's duration: `5.3.2{...}`, `(...).8{...}`. */
const AFTER_DURATION = /(?:\b(?:\d+|x)\.\d\.\d+|\)\.\d+)\{([^}]*)\}/g;

function misplacedNoteEffect(tex: string): string | null {
  for (const m of tex.matchAll(AFTER_DURATION)) {
    // Drop bracketed arguments and quoted text ({txt 'Hold b...'}) so only effect names are left.
    const words = m[1].replace(/\([^)]*\)|'[^']*'|"[^"]*"/g, ' ').split(/\s+/);
    const effect = words.find((w) => NOTE_EFFECTS.has(w));
    if (effect) return `"${m[0]}": put the note effect {${effect}} before the duration, e.g. 5.3{${effect}}.4`;
  }
  return null;
}

/** Parses alphaTex and returns null if it's valid, or a readable error message. */
export function checkTex(tex: string): string | null {
  const misplaced = misplacedNoteEffect(tex);
  if (misplaced) return misplaced;
  try {
    const importer = new alphaTab.importer.AlphaTexImporter();
    importer.initFromString(tex, new alphaTab.Settings());
    importer.readScore();
    return null;
  } catch (e) {
    // alphaTab wraps the parse diagnostics in the `cause` of an UnsupportedFormatError.
    const cause = e instanceof Error ? e.cause : undefined;
    const items = cause instanceof alphaTab.importer.AlphaTexErrorWithDiagnostics ? [...cause.iterateDiagnostics()] : [];
    if (items.length === 0) return e instanceof Error ? e.message : String(e);
    return items
      .map((d) => (d.start ? `line ${d.start.line}, col ${d.start.col}: ${d.message}` : d.message))
      .join('; ');
  }
}

export interface NoteTiming {
  /** When each note is played, in ticks. A chord counts once, and a note held on by a tie isn't played again. */
  notes: number[];
  /** Where each bar starts, and then where the last one ends. */
  bars: number[];
}

export function noteTiming(tex: string): NoteTiming {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  const score = importer.readScore();
  const beats = score.tracks[0].staves[0].bars.flatMap((bar) => bar.voices[0].beats);
  const last = score.masterBars[score.masterBars.length - 1];
  return {
    notes: beats.filter((beat) => beat.notes.some((note) => !note.isTieDestination)).map((beat) => beat.absolutePlaybackStart),
    bars: [...score.masterBars.map((bar) => bar.start), last.start + last.calculateDuration()],
  };
}

/** Finds a bar whose notes don't add up to its time signature, which alphaTab plays without complaint. */
export function unevenBar(tex: string): string | null {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  for (const { bars } of importer.readScore().tracks.flatMap((t) => t.staves)) {
    for (const { index, masterBar, voices } of bars) {
      const length = voices[0].beats.reduce((sum, beat) => sum + beat.playbackDuration, 0);
      const full = masterBar.calculateDuration();
      if (length !== full) return `bar ${index + 1} lasts ${length / 960} quarter notes, not ${full / 960}`;
    }
  }
  return null;
}
