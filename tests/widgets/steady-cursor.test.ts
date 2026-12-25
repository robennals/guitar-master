import { expect, test } from 'vitest';
import { CursorClock, restingScroll } from '@/widgets/steady-cursor';

/** At 60 quarter notes a minute, the music moves 0.96 ticks each millisecond. */
const TICKS_PER_MS = 0.96;

test('the cursor keeps a constant speed though reports come late or early', () => {
  const clock = new CursorClock();
  clock.place(0);
  const speeds: number[] = [];
  let before = 0;
  for (let ms = 10; ms <= 8000; ms += 10) {
    if (ms % 90 === 0) clock.report((ms + (ms % 4) * 15 - 30) * TICKS_PER_MS, 60, ms);
    const tick = clock.now(ms);
    if (ms > 100) speeds.push((tick - before) / 10 / TICKS_PER_MS);
    before = tick;
  }
  expect(Math.min(...speeds)).toBeGreaterThan(0.979);
  expect(Math.max(...speeds)).toBeLessThan(1.021);
});

test('the cursor waits where it is put until the sound starts, then sets off from there', () => {
  const clock = new CursorClock();
  clock.place(500);
  expect(clock.now(10_000)).toBe(500);
  clock.report(590, 60, 10_000);
  expect(clock.now(10_000)).toBe(500);
  expect(clock.now(10_100)).toBeCloseTo(596);
});

test('if the sound stalls, the cursor goes back to it', () => {
  const clock = new CursorClock();
  clock.place(0);
  clock.report(0, 60, 0);
  clock.report(100, 60, 5000);
  expect(clock.now(5000)).toBe(100);
});

test('a phone shows the start of the exercise before it is played, and a wide screen the count-in too', () => {
  // A count-in bar 300px long, after a clef.
  const path = { x0: 100, pxPerTick: 0.075, musicX: 400, endX: 2000, previewWidth: 300, y: 0, h: 50 };
  expect(restingScroll(path, 0, 360)).toBeGreaterThan(350);
  expect(restingScroll(path, 0, 1200)).toBeLessThanOrEqual(0);
  // Paused in the middle, the cursor stays in view on both.
  const cursorX = 100 + 6000 * 0.075;
  for (const width of [360, 1200]) {
    const scroll = restingScroll(path, 6000, width);
    expect(cursorX - scroll).toBeGreaterThan(0);
    expect(cursorX - scroll).toBeLessThan(width);
  }
});
