import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { playerSettings } from '@/widgets/alphatab';

test('players show tab only, unless a lesson asks for standard notation too', () => {
  expect(playerSettings(alphaTab, { showTab: true }).display.staveProfile).toBe('Tab');
  expect(playerSettings(alphaTab, { showTab: true, notation: true }).display.staveProfile).toBe('ScoreTab');
});
