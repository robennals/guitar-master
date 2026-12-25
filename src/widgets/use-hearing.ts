'use client';
import { useEffect, useRef, useState } from 'react';
import { rms, type Hearing } from '@/music/pitch';
import { hearNow, microphoneProblem, newFrame, openMicrophone, type Microphone } from './listen-session';

/** How often to check what's sounding. */
const LISTEN_INTERVAL_MS = 30;

interface MicrophoneControl {
  /** The open microphone, or null. */
  mic: Microphone | null;
  /** Why the microphone didn't open, if it didn't. */
  error: string | null;
  /** Asks for the microphone; call from a click. Resolves to whether it opened. */
  start(): Promise<boolean>;
  stop(): void;
}

/** A microphone to open and close, which closes by itself when the widget goes. */
export function useMicrophone(): MicrophoneControl {
  const [mic, setMic] = useState<Microphone | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => () => mic?.close(), [mic]);

  return {
    mic,
    error,
    async start() {
      setError(null);
      try {
        const opened = await openMicrophone();
        if (!mounted.current) {
          opened.close();
          return false;
        }
        setMic(opened);
        return true;
      } catch (e) {
        setError(microphoneProblem(e));
        return false;
      }
    },
    stop: () => setMic(null),
  };
}

interface HearingControl extends Omit<MicrophoneControl, 'mic'> {
  listening: boolean;
  /** The microphone is on, but nothing is arriving from it. */
  dead: boolean;
}

/** Listens through the microphone, reporting each moment's notes and loudness (RMS), until stopped or the widget goes. */
export function useHearing(onMoment: (heard: Hearing, level: number, frame: Float32Array, sampleRate: number) => void): HearingControl {
  const { mic, error, start, stop } = useMicrophone();
  const [dead, setDead] = useState(false);
  const latest = useRef(onMoment);
  latest.current = onMoment;

  useEffect(() => {
    if (!mic) return;
    const frame = newFrame();
    const timer = setInterval(() => {
      const heard = hearNow(mic, frame);
      setDead(mic.dead());
      latest.current(heard, rms(frame), frame, mic.sampleRate);
    }, LISTEN_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [mic]);

  return { listening: mic !== null, dead, error, start, stop };
}
