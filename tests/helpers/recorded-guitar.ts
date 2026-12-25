import * as alphaTab from '@coderline/alphatab';
import { readFileSync } from 'node:fs';

export const RATE = 44100;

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
export function render(sound: string, tex: string, metronomeVolume = 0): Float32Array {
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
