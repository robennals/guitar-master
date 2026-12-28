'use client';

declare global {
  interface Navigator {
    /** Safari only: tells iOS what the page's sound is for. https://www.w3.org/TR/audio-session/ */
    audioSession?: { type: 'auto' | 'playback' | 'play-and-record' };
  }
}

let openMicrophones = 0;
const onMicrophone = new Set<() => void>();

/**
 * Lets the page be heard on an iPhone whose Ring/Silent switch is set to
 * silent, which otherwise mutes web audio as if it were a ringtone.
 * Call when the learner asks to hear something, as it can stop other apps' music.
 */
export function playInSilentMode(): void {
  // iOS can't record in 'playback' mode. While it's recording, the silent switch doesn't mute the page anyway.
  if (navigator.audioSession && openMicrophones === 0) navigator.audioSession.type = 'playback';
}

/**
 * Calls `letGo` just before a microphone opens and just after the last one closes. iOS changes
 * the sound hardware at both, and audio that was already open can stay silent from then on
 * while claiming to run, so players should close theirs and make new audio for the next tap.
 */
export function whenMicrophoneChanges(letGo: () => void): () => void {
  onMicrophone.add(letGo);
  return () => {
    onMicrophone.delete(letGo);
  };
}

let letGoOfAudio: (() => void) | null = null;

/**
 * Call when about to play, with how to give the audio up again. Whatever had it before is told to
 * close its audio, so sounds don't pile up: phones allow only so much audio at once, and stop it without saying so.
 */
export function takeAudio(letGo: () => void): void {
  if (letGoOfAudio !== letGo) letGoOfAudio?.();
  letGoOfAudio = letGo;
}

/** Makes the next `playInSilentMode` ask iOS for the sound hardware afresh, after it got stuck. */
export function resetAudioSession(): void {
  if (navigator.audioSession && openMicrophones === 0) navigator.audioSession.type = 'auto';
}

/** Call before asking for the microphone. Returns a function to call once it's closed. */
export function allowMicrophone(): () => void {
  if (openMicrophones === 0) for (const letGo of onMicrophone) letGo();
  openMicrophones++;
  // Not 'auto': after 'playback', iOS can leave the microphone on but sending silence.
  if (navigator.audioSession) navigator.audioSession.type = 'play-and-record';
  let done = false;
  return () => {
    if (done) return;
    done = true;
    openMicrophones--;
    if (openMicrophones > 0) return;
    if (navigator.audioSession) navigator.audioSession.type = 'auto';
    for (const letGo of onMicrophone) letGo();
  };
}
