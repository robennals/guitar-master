'use client';
import { trackError } from '@/lib/analytics';

/**
 * What went wrong:
 * - stalled: playing, but no sound is being asked for, so nothing moves
 * - not-ready: new audio never became ready
 * - refused: the player wouldn't start
 * - failed: something threw
 * - recovered: playing works again after one of the above
 * - mic-failed: the microphone didn't open, other than by being refused permission
 * - mic-silent: the microphone is on but sends nothing at all
 */
export type AudioFault = 'stalled' | 'not-ready' | 'refused' | 'failed' | 'recovered' | 'mic-failed' | 'mic-silent';

/** A tab player, a snippet from a chord chart, quiz or play-along, or the microphone. */
type Source = 'tab' | 'snippet' | 'microphone';

interface FaultDetails {
  context?: BaseAudioContext;
  /** A short code for anything else worth knowing. */
  detail?: string;
  error?: unknown;
}

let plays = 0;
let microphoneUsed = false;

/** Counts a press of Play, to see whether faults come after many. */
export function countPlay(): void {
  plays++;
}

/** Notes that the microphone has been opened, to see whether faults follow it. */
export function noteMicrophone(): void {
  microphoneUsed = true;
}

/** Records an audio fault in the analytics, so faults on people's own phones can be worked out. See docs/audio-faults.md. */
export function reportAudioFault(what: AudioFault, where: Source, { context, detail, error }: FaultDetails = {}): void {
  const fault = {
    area: 'audio',
    code: what,
    where,
    // Only the kind of error: messages can hold anything.
    detail: detail ?? (error instanceof Error ? error.name : undefined),
    state: [context?.state ?? 'none', navigator.audioSession?.type ?? 'none', microphoneUsed ? 'mic-used' : 'no-mic'].join(' '),
    count: plays,
  };
  if (what !== 'recovered') console.warn('Audio fault', fault, error ?? '');
  trackError(fault);
}
