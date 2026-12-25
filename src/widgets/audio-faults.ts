'use client';
import { track } from '@/lib/analytics';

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
let microphones = 0;

/** Counts a press of Play, to see whether faults come after many. */
export function countPlay(): void {
  plays++;
}

/** Counts the microphone being opened, to see whether faults follow it. */
export function countMicrophone(): void {
  microphones++;
}

/** Records an audio fault in the analytics, so faults on people's own phones can be worked out. See docs/audio-faults.md. */
export function reportAudioFault(what: AudioFault, where: Source, { context, detail, error }: FaultDetails = {}): void {
  const fault = {
    what,
    where,
    context: context?.state ?? 'none',
    session: navigator.audioSession?.type ?? 'none',
    // Only the kind of error: messages can hold anything.
    detail: detail ?? (error instanceof Error ? error.name : 'none'),
    plays,
    microphones,
  };
  if (what !== 'recovered') console.warn('Audio fault', fault, error ?? '');
  track('audio_fault', fault);
}
