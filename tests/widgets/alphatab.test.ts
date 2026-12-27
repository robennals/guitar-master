import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { cardScale, changesLoudness, fullScreenScale, playerSettings } from '@/widgets/alphatab';

test('players show tab only, unless a lesson asks for standard notation too', () => {
  expect(playerSettings(alphaTab, { showTab: true }).display.staveProfile).toBe('Tab');
  expect(playerSettings(alphaTab, { showTab: true, notation: true }).display.staveProfile).toBe('ScoreTab');
});

test('tab that plays is one scrolling line, while printed tab is broken into lines', () => {
  expect(playerSettings(alphaTab, { showTab: true }).display.layoutMode).toBe('Horizontal');
  expect(playerSettings(alphaTab, { showTab: false, playable: false }).display.layoutMode).toBe('Page');
});

test('full-screen tab grows with the screen, but never too tall to see all of', () => {
  const tabHeight = 150;
  expect(fullScreenScale(370, 700, tabHeight)).toBe(1.2); // phone, upright
  expect(fullScreenScale(780, 380, tabHeight)).toBeCloseTo(1.42); // phone, sideways
  expect(fullScreenScale(780, 180, tabHeight)).toBe(1.2); // phone, sideways, with the browser's bars and tabs showing
  expect(fullScreenScale(1000, 680, tabHeight)).toBeCloseTo(1.82); // iPad, landscape
  expect(fullScreenScale(3000, 2000, tabHeight)).toBe(2.6);
});

test('tab on a lesson card fits the space it has, without getting huge', () => {
  expect(cardScale(330, 400)).toBe(1.25); // phone, upright: scrolls sideways instead of shrinking further
  expect(cardScale(700, 200)).toBeCloseTo(1.03, 1); // phone, sideways
  expect(cardScale(1200, 550)).toBe(1.4); // laptop
});

test('loudness marks show only where the loudness changes', () => {
  const shown = (tex: string) => playerSettings(alphaTab, { showTab: true, loudness: changesLoudness(tex) }).notation.elements.get(alphaTab.NotationElement.EffectDynamics);
  expect(shown('\\tempo 80 . 0.6.4 0.6.4 0.6.2 |')).toBe(false);
  expect(shown('\\tempo 80 . (0.6 2.5).4{bd dy f} (0.6 2.5).4{bd dy mp} r.2 |')).toBe(true);
});
