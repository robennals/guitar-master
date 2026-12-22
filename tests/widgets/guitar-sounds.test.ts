import * as alphaTab from '@coderline/alphatab';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { detectPitch, rms } from '@/music/pitch';
import type { AlphaTabApi } from '@/widgets/alphatab';
import { downloadSound, giveSound, GUITAR_SOUNDS } from '@/widgets/guitar-sounds';

const RATE = 44100;

/** An audio output that plays nothing: exporting needs a synthesizer, and a synthesizer needs an output. */
function silentOutput(): alphaTab.synth.ISynthOutput {
  const never = { on: () => () => {}, off: () => {} };
  const nothing = () => {};
  return {
    sampleRate: RATE,
    ready: never,
    samplesPlayed: never,
    sampleRequest: never,
    open: nothing,
    destroy: nothing,
    play: nothing,
    pause: nothing,
    addSamples: nothing,
    resetSamples: nothing,
    activate: nothing,
    enumerateOutputDevices: async () => [],
    setOutputDevice: async () => {},
    getOutputDevice: async () => null,
  };
}

/** The sound of some alphaTex played by alphaTab's own synthesizer (its left channel). */
function render(sound: string, tex: string, metronomeVolume = 0): Float32Array {
  const settings = new alphaTab.Settings();
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, settings);
  const midi = new alphaTab.midi.MidiFile();
  new alphaTab.midi.MidiFileGenerator(importer.readScore(), settings, new alphaTab.midi.AlphaSynthMidiFileHandler(midi)).generate();
  const options = new alphaTab.synth.AudioExportOptions();
  options.sampleRate = RATE;
  options.metronomeVolume = metronomeVolume;
  options.soundFonts = [new Uint8Array(readFileSync(`public/guitar-sounds/${sound}.sf3`))];
  const exporter = new alphaTab.synth.AlphaSynth(silentOutput(), 500).exportAudio(options, midi, [], new Map());
  const left: number[] = [];
  for (let chunk = exporter.render(500); chunk; chunk = exporter.render(500)) {
    for (let i = 0; i < chunk.samples.length; i += 2) left.push(chunk.samples[i]);
  }
  return Float32Array.from(left);
}

const peak = (samples: Float32Array) => samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);

describe.each(GUITAR_SOUNDS.map((s) => s.id))('%s', (sound) => {
  test('every note from the low E to the 20th fret is in tune and about as loud as the rest', () => {
    const openStrings = [{ string: 1, midi: 64 }, { string: 6, midi: 40 }];
    const notes = Array.from({ length: 45 }, (_, i) => 40 + i);
    const beats = notes.map((midi, i) => {
      const { string, midi: open } = openStrings.find((s) => s.midi <= midi)!;
      return `${midi - open}.${string}.4${i % 4 === 3 ? ' |' : ''}`;
    });
    // Half a second each.
    const audio = render(sound, `\\tempo 120 . ${beats.join(' ')}`);
    const heard = notes.map((midi, i) => {
      const settled = audio.slice((i * 0.5 + 0.25) * RATE, (i * 0.5 + 0.45) * RATE);
      return { midi, off: (detectPitch(settled, RATE)?.midi ?? NaN) - midi, loudness: rms(settled) };
    });
    expect(heard.filter((n) => !(Math.abs(n.off) < 0.25))).toEqual([]);
    expect(heard.filter((n) => n.loudness < 0.02 || n.loudness > 0.12)).toEqual([]);
  });

  test('a loud six-string chord does not distort', () => {
    const loudest = peak(render(sound, '\\tempo 80 . (0.6 2.5 2.4 0.3 0.2 0.1).1{dy ff}'));
    expect(loudest).toBeGreaterThan(0.3);
    expect(loudest).toBeLessThanOrEqual(1);
  });

  test('the metronome clicks', () => {
    expect(peak(render(sound, '\\tempo 120 . r.1', 1))).toBeGreaterThan(0.2);
  });
});

describe('downloadSound', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('downloads a sound once for every player, but tries again after a failure', async () => {
    const fetchSound = vi.fn(async () => new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetchSound);
    await expect(downloadSound('nylon')).rejects.toThrow('503');

    fetchSound.mockImplementation(async () => new Response(Uint8Array.from([1, 2])));
    expect(await Promise.all([downloadSound('nylon'), downloadSound('nylon')])).toEqual([Uint8Array.from([1, 2]), Uint8Array.from([1, 2])]);
    expect(fetchSound).toHaveBeenCalledTimes(2);
  });
});

test('a player is given each guitar once, and starts again if it was playing', () => {
  const player = { playerState: 0, loadSoundFont: vi.fn(() => true), stop: vi.fn(), play: vi.fn(() => true) };
  const api = player as Partial<AlphaTabApi> as AlphaTabApi;
  const recordings = new Uint8Array();
  giveSound(api, 'steel', recordings);
  giveSound(api, 'steel', recordings);
  expect(player.loadSoundFont).toHaveBeenCalledTimes(1);
  expect(player.play).not.toHaveBeenCalled();

  player.playerState = 1;
  giveSound(api, 'clean', recordings);
  expect(player.loadSoundFont).toHaveBeenCalledTimes(2);
  expect(player.stop).toHaveBeenCalledTimes(1);
  expect(player.play).toHaveBeenCalledTimes(1);
});
