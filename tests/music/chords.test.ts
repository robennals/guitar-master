import { describe, expect, test } from 'vitest';
import { chordToAlphaTex, parseChordSpec, stringToAlphaTex, strumToAlphaTex } from '@/music/chords';
import { checkTex } from '@/music/tex';

describe('parseChordSpec', () => {
  test('reads compact fret strings, low E first', () => {
    expect(parseChordSpec('x32010')).toEqual({
      strings: ['x', 3, 2, 0, 1, 0], fingers: [null, null, null, null, null, null], baseFret: 1,
    });
  });
  test('reads finger numbers', () => {
    expect(parseChordSpec('022000', '023000').fingers).toEqual([null, 2, 3, null, null, null]);
  });
  test('reads dashed specs with two-digit frets', () => {
    const spec = parseChordSpec('x-x-10-10-10-x');
    expect(spec.strings).toEqual(['x', 'x', 10, 10, 10, 'x']);
    expect(spec.baseFret).toBe(10);
  });
  test('base fret stays 1 when the chord fits in the first 4 frets', () => {
    expect(parseChordSpec('133211').baseFret).toBe(1);
    expect(parseChordSpec('x-2-4-4-4-2').baseFret).toBe(1);
    expect(parseChordSpec('x-3-5-5-5-3').baseFret).toBe(3);
  });
  test('rejects malformed specs', () => {
    expect(() => parseChordSpec('x3201')).toThrow(/6 strings/);
  });
});

describe('chordToAlphaTex', () => {
  test('strummed chord is one beat with every played string', () => {
    const tex = chordToAlphaTex(parseChordSpec('x32010'));
    expect(tex).toContain('(3.5 2.4 0.3 1.2 0.1)');
    expect(checkTex(tex)).toBeNull();
  });
});

describe('stringToAlphaTex', () => {
  test('plays one string at its fret', () => {
    const spec = parseChordSpec('x32010');
    expect(stringToAlphaTex(spec, 1)).toContain(' 3.5.2');
    expect(stringToAlphaTex(spec, 5)).toContain(' 0.1.2');
    expect(checkTex(stringToAlphaTex(spec, 2)!)).toBeNull();
  });
  test('muted strings have no note', () => {
    expect(stringToAlphaTex(parseChordSpec('x32010'), 0)).toBeNull();
  });
});

describe('strumToAlphaTex', () => {
  test('8 slots become eighth-note strums and rests', () => {
    const tex = strumToAlphaTex('D-DU-UDU', parseChordSpec('320003'), 80);
    expect(tex).toContain('\\tempo 80');
    expect(tex.match(/\{bd\}/g)).toHaveLength(3);
    expect(tex.match(/\{bu\}/g)).toHaveLength(3);
    expect(tex.match(/r\.8/g)).toHaveLength(2);
    expect(checkTex(tex)).toBeNull();
  });
  test('16 slots become sixteenths', () => {
    const tex = strumToAlphaTex('D-U-D-U-D-U-D-U-', parseChordSpec('022000'), 70);
    expect(tex).toContain('.16{bd}');
    expect(checkTex(tex)).toBeNull();
  });
  test('rejects other lengths and symbols', () => {
    expect(() => strumToAlphaTex('DUD', parseChordSpec('022000'), 80)).toThrow();
    expect(() => strumToAlphaTex('DDDDDDDX', parseChordSpec('022000'), 80)).toThrow();
  });
});
