// Builds the guitar sounds in public/guitar-sounds from freely licensed recordings. See docs/guitar-sounds.md.
//
//   node scripts/build-guitar-sounds.mjs <folder holding the unpacked source .sf2 files> [sound ids, default all]
//
// The originals are 10-390 MB and hold far more than a lesson needs. Each output keeps one mono
// recording every few frets, trimmed to a few seconds and compressed, as a SoundFont 3 file.
// Needs ffmpeg with libvorbis.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/guitar-sounds');
/** alphaTab's own soundfont, for the metronome click. */
const CLICK_FONT = path.resolve('node_modules/@coderline/alphatab/dist/soundfont/sonivox.sf2');
const CLICK_KEY = 33;
const RATE = 32000;
/** How long a string rings on after a note ends, in seconds: short, as when a finger lifts. */
const RELEASE_SECONDS = 0.4;
const FADE_SECONDS = 0.8;
/** How fast a string dies away once its recording has run out and its loop takes over. */
const LOOP_DECAY_DB_PER_SECOND = 9;
/** Every recording is levelled to this loudness (RMS over its first half second). */
const LEVEL = 0.14;
/** General MIDI's guitars. All play this one, so a snippet naming any of them still sounds. */
const GUITAR_PROGRAMS = [24, 25, 26, 27, 28, 29, 30, 31];

// SoundFont generator numbers.
const GEN = { release: 38, instrument: 41, keyRange: 43, attenuation: 48, sample: 53 };

/**
 * `samples` lists the recordings to keep, by name in the source font.
 * `keys` gives each recording's MIDI note, for a font that doesn't say.
 * `attenuation` (in tenths of a decibel) turns down a sound that seems louder than the others at the same level.
 */
const SOUNDS = [
  {
    id: 'steel',
    source: /^FluidR3_GM\.sf2$/,
    // The names are an octave above the notes they hold.
    samples: ['Steel E3', 'Steel A3', 'Steel D4', 'Steel G4', 'Steel B4', 'Steel E5', 'Steel A5', 'Steel B6', 'Steel E6'],
    keys: [40, 45, 50, 55, 59, 64, 69, 71, 76],
  },
  {
    id: 'nylon',
    source: /^SpanishClassicalGuitar-.*\.sf2$/,
    samples: ['C2', 'D2', 'E2', 'G2', 'A2', 'C3', 'D3', 'F3', 'G3', 'B3', 'C#4', 'E4', 'G4', 'A#4', 'C#5', 'E5', 'G5'],
  },
  {
    id: 'clean',
    source: /^EGuitarFSBS-clean bridge small.*\.sf2$/,
    samples: 'all',
  },
  {
    id: 'jazz',
    source: /^EGuitarFSBS-jazz bridge small.*\.sf2$/,
    samples: 'all',
  },
  {
    id: 'distorted',
    source: /^EGuitarFSBS-dist2 bridge \d+\.sf2$/,
    attenuation: 30,
    // Left channels only: alphaTab can't play stereo pairs.  D5 is left out: its fundamental is so weak it sounds an octave up.
    samples: ['C2_s1', 'E2_s1', 'A2_s2', 'C3_s2', 'D3_s3', 'E3_s3', 'G3_s4', 'B3_s5', 'C#4_s5', 'E4_s6', 'G4_s6', 'B4_s6', 'F5_s6', 'G#5_s6', 'C#6_s6'].map(
      (name) => `${name}_01_L`,
    ),
  },
];

/** Reads the parts of a SoundFont 2 file needed here: its recordings, and its instruments' zones. */
function readSoundFont(file) {
  const data = readFileSync(file);
  const chunks = {};
  const walk = (from, to) => {
    for (let at = from; at + 8 <= to; ) {
      const id = data.toString('latin1', at, at + 4);
      const size = data.readUInt32LE(at + 4);
      if (id === 'LIST') walk(at + 12, at + 8 + size);
      else chunks[id] = data.subarray(at + 8, at + 8 + size);
      at += 8 + size + (size & 1);
    }
  };
  walk(12, data.length);
  const rows = (id, size, read) => Array.from({ length: chunks[id].length / size }, (_, i) => read(chunks[id].subarray(i * size, (i + 1) * size)));
  const samples = rows('shdr', 46, (r) => {
    const [start, end, loopStart, loopEnd, rate] = [20, 24, 28, 32, 36].map((at) => r.readUInt32LE(at));
    const name = r.toString('latin1', 0, 20).split('\0')[0];
    return { name, rate, key: r[40], cents: r.readInt8(41), loopStart: loopStart - start, loopEnd: loopEnd - start, pcm: chunks.smpl.subarray(start * 2, end * 2) };
  }).slice(0, -1);
  const gens = rows('igen', 4, (r) => [r.readUInt16LE(0), r.readUInt16LE(2)]);
  const bags = rows('ibag', 4, (r) => r.readUInt16LE(0));
  const zones = bags.slice(0, -1).map((from, i) => gens.slice(from, bags[i + 1]));
  return { samples, zones };
}

const ffmpeg = (args, input) => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], { input, maxBuffer: 1 << 28, timeout: 20_000 });

/**
 * How far a recording is from its note, in cents, once the pluck has settled. Some of the originals
 * are up to 30 cents sharp. Compares the sound with itself one or more periods later, looking only near the
 * expected note.
 */
function centsOff(pcm, key) {
  const period = RATE / (440 * 2 ** ((key - 69) / 12));
  // Several periods at once, for precision, but few enough that the next period along is well outside the search.
  const periods = Math.min(8, Math.max(1, Math.round(1500 / period)));
  const from = Math.round(RATE * 0.3);
  const window = Math.min(RATE / 2, pcm.length - from - 2000);
  const similarity = (lag) => {
    let both = 0;
    let a = 0;
    let b = 0;
    for (let i = from; i < from + window; i++) {
      both += pcm[i] * pcm[i + lag];
      a += pcm[i] ** 2;
      b += pcm[i + lag] ** 2;
    }
    return both / Math.sqrt(a * b);
  };
  // Within 60 cents either way.
  const low = Math.floor(periods * period * 2 ** (-60 / 1200));
  const high = Math.ceil(periods * period * 2 ** (60 / 1200));
  let best = low;
  for (let lag = low; lag <= high; lag++) if (similarity(lag) > similarity(best)) best = lag;
  // The true peak is between samples: fit a parabola through its neighbours.
  const [before, at, after] = [best - 1, best, best + 1].map(similarity);
  const lag = best + (before - after) / (2 * (before - 2 * at + after));
  return 1200 * Math.log2((periods * period) / lag);
}

/** Carries on a recording that is shorter than `length` by repeating its loop, dying away. */
function sustain(pcm, loopStart, loopEnd, length) {
  if (pcm.length >= length || loopEnd <= loopStart) return pcm;
  const longer = new Float32Array(length);
  longer.set(pcm.subarray(0, loopEnd));
  for (let i = loopEnd; i < length; i++) {
    const decay = 10 ** ((-LOOP_DECAY_DB_PER_SECOND * (i - loopEnd)) / RATE / 20);
    longer[i] = pcm[loopStart + ((i - loopEnd) % (loopEnd - loopStart))] * decay;
  }
  return longer;
}

/** Trims a recording to start at the pluck, fades it out, levels it and compresses it. */
function compress(sample) {
  const raw = ffmpeg(['-f', 's16le', '-ar', `${sample.rate}`, '-ac', '1', '-i', '-', '-ar', `${RATE}`, '-f', 'f32le', '-'], sample.pcm);
  const all = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
  const peak = all.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  const pluck = Math.max(0, all.findIndex((v) => Math.abs(v) > peak * 0.05) - Math.round(RATE * 0.003));
  // Low strings ring longest.
  const seconds = Math.min(5, Math.max(2.5, 5 - (sample.key - 45) / 14));
  const wanted = pluck + Math.round(seconds * RATE);
  const [loopStart, loopEnd] = [sample.loopStart, sample.loopEnd].map((at) => Math.round((at * RATE) / sample.rate));
  const pcm = sustain(all, loopStart, loopEnd, wanted).slice(pluck, wanted);
  const cents = centsOff(pcm, sample.key);
  const start = pcm.subarray(0, RATE / 2);
  const gain = LEVEL / Math.sqrt(start.reduce((sum, v) => sum + v * v, 0) / start.length);
  const fade = Math.min(pcm.length, Math.round(FADE_SECONDS * RATE));
  let loudest = 0;
  for (let i = 0; i < pcm.length; i++) {
    const left = pcm.length - i;
    pcm[i] *= gain * (left < fade ? (left / fade) ** 2 : 1);
    loudest = Math.max(loudest, Math.abs(pcm[i]));
  }
  if (loudest > 1) console.warn(`  ${sample.name} clips (${loudest.toFixed(2)})`);
  const ogg = ffmpeg(
    ['-f', 'f32le', '-ar', `${RATE}`, '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-f', 'ogg', '-'],
    Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength),
  );
  // alphaTab's reader doesn't skip the padding after an odd-length chunk, so keep every length even.
  const data = Buffer.concat([ogg, Buffer.alloc(ogg.length & 1)]);
  console.log(`  ${sample.name}: ${cents.toFixed(0)} cents off, corrected`);
  return { ...sample, cents: -Math.round(cents), rate: RATE, data, seconds: pcm.length / RATE };
}

const u16 = (...values) => {
  const b = Buffer.alloc(values.length * 2);
  values.forEach((v, i) => b.writeUInt16LE(v & 0xffff, i * 2));
  return b;
};
const u32 = (...values) => {
  const b = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => b.writeUInt32LE(v, i * 4));
  return b;
};
const text = (s, size) => {
  const b = Buffer.alloc(size);
  b.write(s.slice(0, size - 1), 'latin1');
  return b;
};
const chunk = (id, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from(id, 'latin1'), u32(body.length), body, Buffer.alloc(body.length & 1)]);
};

/** Writes a font with one guitar and the metronome click. */
function writeSoundFont(sound, guitar, click) {
  // The click stays uncompressed, so its loop points still hold. It goes first, where its position in samples is a whole number.
  const samples = [{ ...click.sample, data: click.sample.pcm }, ...guitar];
  let at = 0;
  const headers = samples.map((s, i) => {
    const compressed = i > 0;
    // Positions count bytes for compressed samples and 16-bit samples for the rest.
    const [start, end] = compressed ? [at, at + s.data.length] : [at / 2, (at + s.data.length) / 2];
    at += s.data.length;
    const loop = compressed ? [0, 0] : [start + s.loopStart, start + s.loopEnd];
    return Buffer.concat([text(s.name, 20), u32(start, end, ...loop, s.rate), Buffer.from([s.key, s.cents & 0xff]), u16(0, compressed ? 0x11 : 1)]);
  });

  const releaseGen = [GEN.release, Math.round(1200 * Math.log2(RELEASE_SECONDS))];
  const guitarZones = guitar.map((s, i) => {
    // Each recording covers the frets nearest to it, and the end ones cover everything beyond.
    const low = i === 0 ? 0 : Math.floor((guitar[i - 1].key + s.key) / 2) + 1;
    const high = i === guitar.length - 1 ? 127 : Math.floor((s.key + guitar[i + 1].key) / 2);
    return [[GEN.keyRange, low | (high << 8)], [GEN.attenuation, sound.attenuation ?? 0], releaseGen, [GEN.sample, i + 1]];
  });
  const clickZone = [...click.zone.filter(([gen]) => gen !== GEN.sample), [GEN.sample, 0]];
  const zones = [...guitarZones, clickZone];
  const presets = [...GUITAR_PROGRAMS.map((program) => ({ name: `${sound.id} guitar`, program, bank: 0, instrument: 0 })), { name: 'click', program: 0, bank: 128, instrument: 1 }];

  let gens = 0;
  const bags = [...zones, []].map((zone) => {
    const bag = u16(gens, 0);
    gens += zone.length;
    return bag;
  });
  const presetHeader = (name, program, bank, bag) => Buffer.concat([text(name, 20), u16(program, bank, bag), u32(0, 0, 0)]);
  const noModulators = Buffer.alloc(10);
  const list = (type, ...parts) => chunk('LIST', Buffer.from(type, 'latin1'), ...parts);
  const body = [
    list('INFO', chunk('ifil', u16(3, 0)), chunk('isng', text('EMU8000', 8)), chunk('INAM', text(`${sound.id} guitar`, 32))),
    list('sdta', chunk('smpl', ...samples.map((s) => s.data))),
    list(
      'pdta',
      chunk('phdr', ...presets.map((p, i) => presetHeader(p.name, p.program, p.bank, i)), presetHeader('EOP', 0, 0, presets.length)),
      chunk('pbag', ...presets.map((_, i) => u16(i, 0)), u16(presets.length, 0)),
      chunk('pmod', noModulators),
      chunk('pgen', ...presets.map((p) => u16(GEN.instrument, p.instrument)), u16(0, 0)),
      chunk('inst', text('guitar', 20), u16(0), text('click', 20), u16(guitarZones.length), text('EOI', 20), u16(zones.length)),
      chunk('ibag', ...bags),
      chunk('imod', noModulators),
      chunk('igen', ...zones.flat().map(([gen, amount]) => u16(gen, amount)), u16(0, 0)),
      chunk('shdr', ...headers, Buffer.concat([text('EOS', 20), Buffer.alloc(26)])),
    ),
  ];
  return chunk('RIFF', Buffer.from('sfbk', 'latin1'), ...body);
}

function findClick() {
  const { samples, zones } = readSoundFont(CLICK_FONT);
  const zone = zones.find((z) => z.some(([gen, amount]) => gen === GEN.keyRange && amount === (CLICK_KEY | (CLICK_KEY << 8))));
  const sampleIndex = zone.find(([gen]) => gen === GEN.sample)[1];
  return { zone, sample: samples[sampleIndex] };
}

const [sourceDir, ...onlyIds] = process.argv.slice(2);
if (!sourceDir) throw new Error('Usage: node scripts/build-guitar-sounds.mjs <folder holding the unpacked source .sf2 files> [sound ids]');
const files = readdirSync(sourceDir, { recursive: true }).map(String);
const click = findClick();
mkdirSync(OUT_DIR, { recursive: true });
for (const sound of SOUNDS.filter((s) => onlyIds.length === 0 || onlyIds.includes(s.id))) {
  const file = files.find((f) => sound.source.test(path.basename(f)));
  if (!file) throw new Error(`No file matching ${sound.source} in ${sourceDir}`);
  const { samples } = readSoundFont(path.join(sourceDir, file));
  const wanted = sound.samples === 'all' ? samples : sound.samples.map((name) => samples.find((s) => s.name === name) ?? fail(`${file} has no ${name}`));
  const guitar = wanted.map((s, i) => compress({ ...s, key: sound.keys?.[i] ?? s.key })).sort((a, b) => a.key - b.key);
  const font = writeSoundFont(sound, guitar, click);
  writeFileSync(path.join(OUT_DIR, `${sound.id}.sf3`), font);
  console.log(`${sound.id}: ${guitar.length} recordings, ${guitar.reduce((t, s) => t + s.seconds, 0).toFixed(0)} s, ${(font.length / 1024).toFixed(0)} KB`);
}

function fail(message) {
  throw new Error(message);
}
