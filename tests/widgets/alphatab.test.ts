import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { fullScreenScale, playerSettings } from '@/widgets/alphatab';

test('players show tab only, unless a lesson asks for standard notation too', () => {
  expect(playerSettings(alphaTab, { showTab: true }).display.staveProfile).toBe('Tab');
  expect(playerSettings(alphaTab, { showTab: true, notation: true }).display.staveProfile).toBe('ScoreTab');
});

test('full-screen tab grows with the screen, within limits', () => {
  expect(fullScreenScale(390)).toBe(1.2); // phone, upright
  expect(fullScreenScale(844)).toBe(1.5); // phone, sideways
  expect(fullScreenScale(1024)).toBe(1.9); // iPad, landscape
  expect(fullScreenScale(1440)).toBe(2.6); // laptop
  expect(fullScreenScale(3000)).toBe(2.6);
});
