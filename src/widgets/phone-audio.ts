'use client';

declare global {
  interface Navigator {
    /** Safari only: tells iOS what the page's sound is for. https://www.w3.org/TR/audio-session/ */
    audioSession?: { type: 'auto' | 'playback' };
  }
}

let openMicrophones = 0;

/**
 * Lets the page be heard on an iPhone whose Ring/Silent switch is set to
 * silent, which otherwise mutes web audio as if it were a ringtone.
 * Call when the learner asks to hear something, as it can stop other apps' music.
 */
export function playInSilentMode(): void {
  // iOS can't record in 'playback' mode. While it's recording, the silent switch doesn't mute the page anyway.
  if (navigator.audioSession && openMicrophones === 0) navigator.audioSession.type = 'playback';
}

/** Call before asking for the microphone. Returns a function to call once it's closed. */
export function allowMicrophone(): () => void {
  openMicrophones++;
  if (navigator.audioSession) navigator.audioSession.type = 'auto';
  let done = false;
  return () => {
    if (done) return;
    done = true;
    openMicrophones--;
  };
}
