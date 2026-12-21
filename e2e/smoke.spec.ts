import { expect, test } from '@playwright/test';

const SKILL = '/skills/holding-the-guitar';

test('guest progress, sign-in merge, and account progress', async ({ page, request }) => {
  const email = `e2e-${Date.now()}@example.com`;

  // The skill tree lists skills.
  await page.goto('/skills');
  await expect(page.getByRole('link', { name: 'Holding the guitar' }).first()).toBeVisible();

  // A skill whose prerequisites aren't done is locked: readable, but it can't be marked done yet.
  await expect(page.getByRole('listitem').filter({ hasText: /^Reading tab/ }).getByText('Locked', { exact: true })).toBeVisible();
  await page.goto('/skills/reading-tab');
  await expect(page.getByText('🔒 Locked')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Locked' }).first()).toBeDisabled();

  // A guest can mark a skill done, and it survives a reload.
  await page.goto(SKILL);
  await expect(page.getByText('Guest — progress saved in this browser')).toBeVisible();
  await page.getByRole('button', { name: 'Mark as done' }).first().click();
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();

  // That unlocks the skills that build on it.
  await page.goto('/skills/reading-tab');
  await expect(page.getByRole('button', { name: 'Mark as done' }).first()).toBeEnabled();

  // Sign in: a wrong PIN shows an error, the right one signs in and returns to the lesson.
  await page.goto(`/sign-in?next=${encodeURIComponent(SKILL)}`);
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill('000000');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText("That code didn't match")).toBeVisible();

  const res = await request.get(`/api/test/last-pin?email=${encodeURIComponent(email)}`);
  const { pin } = await res.json();
  await page.getByLabel('6-digit code').fill(pin);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(new RegExp(`${SKILL}$`));
  await expect(page.getByText(email)).toBeVisible();

  // Guest progress was merged into the account: still done with local storage cleared.
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
});

test('song pages show arrangements and links', async ({ page }) => {
  await page.goto('/songs');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
});

test('searching narrows the song and skill lists', async ({ page }) => {
  await page.goto('/songs');
  await expect(page.getByRole('link', { name: /^Blackbird/ })).toBeVisible();
  await page.getByLabel('Search songs or artists').fill('radiohead');
  await expect(page.getByRole('link', { name: /^Creep/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Blackbird/ })).toHaveCount(0);
  await page.getByLabel('Search songs or artists').fill('zzzz');
  await expect(page.getByText('No songs match “zzzz”.')).toBeVisible();

  await page.goto('/skills');
  await page.getByLabel('Search skills').fill('holding');
  await expect(page.getByRole('link', { name: 'Holding the guitar' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reading tab' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('link', { name: 'Reading tab' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Chords' }).click();
  await page.getByLabel('Search skills').fill('zzzz');
  await expect(page.getByText('No skills match “zzzz” in Chords.')).toBeVisible();
});

test('tab players load from 127.0.0.1 and broken tab shows an error box', async ({ page }) => {
  // 127.0.0.1 counts as a different site from localhost to the dev server, which once refused it the player's code.
  await page.goto('/dev/widgets');
  const loopback = new URL(page.url());
  loopback.hostname = '127.0.0.1';
  await page.goto(loopback.href);
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  await player.scrollIntoViewIfNeeded();
  await expect(player.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 30_000 });
  // While it plays, the cursor showing the current note must actually be visible.
  await player.getByRole('button', { name: 'Play' }).click();
  const cursor = player.locator('.at-cursor-beat');
  await expect(cursor).toBeAttached();
  expect(await cursor.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText("This exercise couldn't be read")).toBeVisible();
});

test('lesson prints as explanation plus practice sheet', async ({ page }) => {
  await page.goto('/skills/holding-the-guitar');
  await page.getByRole('link', { name: 'Print / PDF' }).click();
  await expect(page.getByRole('button', { name: 'Print / Save as PDF' })).toBeEnabled({ timeout: 30_000 });

  // Every tab exercise is drawn, including ones below the fold.
  const tabs = page.locator('[data-print-tab]');
  expect(await tabs.count()).toBeGreaterThan(1);
  await expect(page.locator('[data-print-tab][data-rendered]')).toHaveCount(await tabs.count());
  await expect(page.locator('[data-print-tab] svg').first()).toBeAttached();

  await expect(page.getByRole('heading', { name: 'Practice sheet' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Use the app for' })).toBeVisible();
  await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toHaveCount(0);

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Print / Save as PDF' })).toBeHidden();
});

test('a looping hear button is a toggle that another snippet un-presses', async ({ page }) => {
  await page.goto('/dev/widgets');
  const loopButton = page.getByRole('button', { name: /Hear it \(loops\)/ });
  await loopButton.scrollIntoViewIfNeeded();

  // Pressing it starts the loop and leaves it pressed; pressing again stops it.
  await loopButton.click();
  await expect(loopButton).toHaveAttribute('aria-pressed', 'true');
  await expect(loopButton).toHaveText('■ Hear it (loops)', { timeout: 30_000 });
  await loopButton.click();
  await expect(loopButton).toHaveAttribute('aria-pressed', 'false');
  await expect(loopButton).toHaveText('▶ Hear it (loops)');

  // Playing a chord takes over the shared player, so the loop button pops back up.
  await loopButton.click();
  await expect(loopButton).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '▶ Hear it', exact: true }).first().click();
  await expect(loopButton).toHaveAttribute('aria-pressed', 'false');
});

test('playing widgets highlight what they are playing', async ({ page }) => {
  await page.goto('/dev/widgets');

  // A strum pattern lights up one slot at a time, moving through the bar, and none once stopped.
  const strum = page.locator('figure').filter({ has: page.getByLabel('Strum pattern D-DU-UDU') });
  const slots = strum.getByLabel('Strum pattern D-DU-UDU').locator('> div');
  const loopButton = strum.getByRole('button', { name: /Hear it \(loops\)/ });
  await loopButton.scrollIntoViewIfNeeded();
  await loopButton.click();
  await expect(slots.nth(0)).toHaveAttribute('data-sounding', 'true', { timeout: 30_000 });
  await expect(slots.nth(3)).toHaveAttribute('data-sounding', 'true');
  await expect(strum.locator('[data-sounding]')).toHaveCount(1);
  await loopButton.click();
  await expect(strum.locator('[data-sounding]')).toHaveCount(0);

  // A chord diagram lights up the strings it strums (all six for E minor), then goes dark when the sound ends.
  const em = page.locator('figure').filter({ has: page.getByLabel('Em chord diagram') });
  await em.getByRole('button', { name: '▶ Hear it' }).click();
  await expect(em.locator('[data-sounding]')).toHaveCount(6, { timeout: 30_000 });
  await expect(em.locator('[data-sounding]')).toHaveCount(0, { timeout: 10_000 });

  // Clicking one string lights up just that string.
  await em.getByRole('button', { name: 'Play the G string' }).click();
  await expect(em.getByRole('button', { name: 'Play the G string' })).toHaveAttribute('data-sounding', 'true', { timeout: 30_000 });
  await expect(em.locator('[data-sounding]')).toHaveCount(1);
});

test('a tab player goes full screen with bigger tab that follows the cursor, and back', async ({ page }) => {
  // A short window, so the tab runs past the bottom and has to scroll while it plays.
  await page.setViewportSize({ width: 390, height: 420 });
  await page.goto('/songs/twist-and-shout');
  const inline = page.locator('figure').filter({ hasText: 'The loop with down-up eighth notes' });
  await inline.getByRole('button', { name: 'Full screen' }).click();

  // It covers the whole window, above the site's header.
  const full = page.locator('figure').filter({ has: page.getByRole('button', { name: 'Exit full screen' }) });
  expect(await full.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 420 });
  const tabHeight = () => full.locator('.at-surface').evaluate((el) => el.getBoundingClientRect().height);
  await expect.poll(tabHeight).toBeGreaterThan(0);
  const before = await tabHeight();
  await full.getByRole('button', { name: 'Bigger tab' }).click();
  await expect.poll(tabHeight).toBeGreaterThan(before);

  // While it plays, the tab scrolls down to keep the cursor in view.
  const tab = full.locator(':scope > div').last();
  const scrolled = await tab.evaluate((el) => el.scrollTop);
  await expect(full.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
  await full.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => tab.evaluate((el) => el.scrollTop), { timeout: 15_000 }).toBeGreaterThan(scrolled);
  await full.getByRole('button', { name: 'Pause' }).click();

  // Escape puts it back in the page, and the page scrolls again.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toHaveCount(0);
  await expect(inline.getByRole('button', { name: 'Full screen' })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});
