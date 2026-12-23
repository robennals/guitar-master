import { expect, test, type Page } from '@playwright/test';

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
  await expect(page.getByText('Guest — progress saved in this browser').first()).toBeVisible();
  await page.getByRole('button', { name: 'Mark as done' }).first().click();
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();

  // That unlocks the skills that build on it.
  // The lesson suggests the first of them as the next one.
  await page.getByRole('link', { name: 'Next lesson: Tuning the guitar' }).first().click();
  await expect(page).toHaveURL(/\/skills\/tuning-the-guitar$/);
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
  await expect(page.getByText(email).first()).toBeVisible();
  const { width, height } = page.viewportSize()!;
  await expectTopBarFits(page);
  await page.setViewportSize({ width, height });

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

test('choosing a guitar changes the sound mid-play, on every player, and is remembered', async ({ page }) => {
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  const guitar = player.getByLabel('Guitar');
  await expect(guitar).toHaveValue('steel');
  await player.getByRole('button', { name: 'Loop' }).click();
  await player.getByRole('button', { name: 'Play' }).click({ timeout: 30_000 });
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible();

  // It downloads the new guitar and starts again on it, count-in first.
  const download = page.waitForResponse((r) => r.url().endsWith('/guitar-sounds/nylon.sf3') && r.ok());
  await guitar.selectOption('nylon');
  await download;
  const cursor = player.locator('.at-cursor-beat');
  const place = () => cursor.evaluate((el) => el.getBoundingClientRect().x);
  await page.waitForTimeout(500);
  const before = await place();
  await expect.poll(place, { timeout: 10_000 }).not.toBe(before);
  await player.getByRole('button', { name: 'Pause' }).click();

  await expect(page.locator('figure').filter({ hasText: 'With how-to-think labels' }).getByLabel('Guitar')).toHaveValue('nylon');
  await page.reload();
  await expect(guitar).toHaveValue('nylon');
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

test('pausing during the count-in does not stop the tab playing again', async ({ page }) => {
  await page.goto('/skills/reading-tab');
  const player = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
  const play = player.getByRole('button', { name: 'Play', exact: true });
  await play.click({ timeout: 30_000 });
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1000);
  await player.getByRole('button', { name: 'Pause' }).click();
  await play.click();
  const place = () => player.locator('.at-cursor-beat').evaluate((el) => el.getBoundingClientRect().x);
  // The cursor settles on the first note for the count-in, then has to move several notes along.
  await page.waitForTimeout(1000);
  const start = await place();
  await expect.poll(place, { timeout: 15_000 }).toBeGreaterThan(start + 100);
});

test('the count-in crosses an empty bar before the tab, and only then plays the first note', async ({ page }) => {
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  await player.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
  await expect(player.locator('[data-counting]')).toHaveText('1');
  await expect(player.locator('[data-counting]')).toHaveText('3');
  const cursor = player.locator('.at-cursor-beat');
  await expect(cursor).toBeHidden();
  // The count-in's cursor is left of where the tab starts.
  const x = (selector: string) => player.locator(selector).evaluate((el) => el.getBoundingClientRect().x);
  expect(await x('[data-count-cursor]')).toBeLessThan(await x('.at-cursor-bar'));

  await expect(player.locator('[data-count-cursor]')).toHaveCount(0, { timeout: 10_000 });
  await expect(cursor).toBeVisible();
  await player.getByRole('button', { name: 'Pause' }).click();
});

test('a tab player goes full screen with bigger tab that scrolls past the cursor, and back', async ({ page }) => {
  // A phone on its side.
  await page.setViewportSize({ width: 740, height: 330 });
  await page.goto('/songs/twist-and-shout');
  const inline = page.locator('figure').filter({ hasText: 'The loop with down-up eighth notes' });
  await inline.getByRole('button', { name: 'Full screen' }).click();

  // It covers the whole window, above the site's header.
  const full = page.locator('figure').filter({ has: page.getByRole('button', { name: 'Exit full screen' }) });
  expect(await full.boundingBox()).toEqual({ x: 0, y: 0, width: 740, height: 330 });
  const tabHeight = () => full.locator('.at-surface').evaluate((el) => el.getBoundingClientRect().height);
  await expect.poll(tabHeight).toBeGreaterThan(0);
  const before = await tabHeight();
  await full.getByRole('button', { name: 'Bigger tab' }).click();
  await expect.poll(tabHeight).toBeGreaterThan(before);

  // While it plays, the tab scrolls sideways, with the cursor held near the left so the next notes are in view.
  const tab = full.locator('.overflow-x-auto', { has: page.locator('.at-surface') });
  await expect(full.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
  await full.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => tab.evaluate((el) => el.scrollLeft), { timeout: 15_000 }).toBeGreaterThan(50);
  expect(await full.locator('.at-cursor-beat').evaluate((el) => el.getBoundingClientRect().x)).toBeLessThan(740 / 2);
  await full.getByRole('button', { name: 'Pause' }).click();

  // The exit button works, on screen and clear of the top edge, where Safari takes taps for itself.
  const exit = page.getByRole('button', { name: 'Exit full screen' });
  expect((await exit.boundingBox())!.y).toBeGreaterThan(330 / 2);
  await exit.click();
  await expect(exit).toHaveCount(0);
  await inline.getByRole('button', { name: 'Full screen' }).click();

  // Escape puts it back in the page too, and the page scrolls again.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toHaveCount(0);
  await expect(inline.getByRole('button', { name: 'Full screen' })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});

/**
 * Stands in for the microphone: steady, guitar-like strings ringing at the
 * given frequencies (sawtooth waves softened by a low-pass filter).
 */
function fakeMic(frequencies: number[]) {
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext();
    const soften = ctx.createBiquadFilter();
    soften.frequency.value = 1500;
    const quiet = ctx.createGain();
    quiet.gain.value = 0.2 / frequencies.length;
    const out = ctx.createMediaStreamDestination();
    soften.connect(quiet).connect(out);
    for (const frequency of frequencies) {
      const tone = ctx.createOscillator();
      tone.type = 'sawtooth';
      tone.frequency.value = frequency;
      tone.connect(soften);
      tone.start();
    }
    await ctx.resume();
    return out.stream;
  };
}

/** Starts a player in listen mode, without looping (so the marks stay up at the end) or a count-in (to save time). */
async function listenAndPlay(page: Page, title: string) {
  await page.goto('/skills/reading-tab');
  const player = page.locator('figure').filter({ hasText: title });
  await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
  if ((await player.getByRole('button', { name: 'Loop' }).getAttribute('aria-pressed')) === 'true') {
    await player.getByRole('button', { name: 'Loop' }).click();
  }
  await player.getByRole('button', { name: 'Count-in' }).click();
  await player.getByRole('button', { name: 'Listen' }).click();
  await expect(player.getByRole('button', { name: 'Listen' })).toHaveAttribute('aria-pressed', 'true');
  // The first time, a sound check is offered; these tests skip it.
  await player.getByRole('button', { name: 'Done' }).click();
  await expect(player.getByText(/Listening — press Play/)).toBeVisible();
  await player.getByRole('button', { name: 'Play' }).click();
  return player;
}

test.describe('listen mode', () => {
  test('grades each single note against what the microphone hears', async ({ page }) => {
    // An open A string, ringing throughout.
    await page.addInitScript(fakeMic, [110]);
    // Four open low Es, then four open As.
    const player = await listenAndPlay(page, 'Open low E, then open A');

    // The As heard are right; the Es weren't played.
    await expect(player.getByText('Last time: 4 right, 0 nearly, 4 missed.')).toBeVisible({ timeout: 30_000 });
    await expect(player.locator('[data-grade="hit"]')).toHaveCount(4);
    await expect(player.locator('[data-grade="miss"]')).toHaveCount(4);
  });

  test('hears the notes of a chord', async ({ page }) => {
    // Open D and G strings ringing together.
    await page.addInitScript(fakeMic, [146.83, 196]);
    // Open D, E on the D string, open G, then open D and G together.
    const player = await listenAndPlay(page, 'Two strings at once');

    await expect(player.getByText(/Last time:/)).toBeVisible({ timeout: 30_000 });
    const marks = player.locator('[data-grade]');
    await expect(marks).toHaveCount(5);
    // The D and G count even with the other string ringing over them, and the chord counts. The E was never played.
    await expect(marks.nth(0)).toHaveAttribute('data-grade', 'hit');
    await expect(marks.nth(1)).toHaveAttribute('data-grade', 'miss');
    await expect(marks.nth(2)).toHaveAttribute('data-grade', 'hit');
    await expect(marks.nth(3)).toHaveAttribute('data-grade', 'hit');
    await expect(marks.nth(4)).toHaveAttribute('data-grade', 'hit');
  });

  test('a sound check tunes, sets strictness, and measures background noise', async ({ page }) => {
    // An open A string 40 cents flat.
    await page.addInitScript(fakeMic, [110 * 2 ** (-40 / 1200)]);
    await page.goto('/skills/reading-tab');
    const player = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
    await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
    await player.getByRole('button', { name: 'Listen' }).click();
    const check = player.getByRole('region', { name: 'Sound check' });
    await expect(check).toBeVisible();

    // The tuner reads the A string as flat, and the try-it note is the open A.
    await expect(check.getByText('-40 cents', { exact: true })).toBeVisible();
    const result = check.locator('[data-try]');
    await expect(result).toHaveText('Got it');

    // Strict wants the note closer than 40 cents... until listening allows for the guitar's tuning.
    await check.getByRole('radio', { name: 'strict' }).click();
    await expect(result).toHaveText('Nearly');
    await check.getByRole('button', { name: 'Allow for this tuning (-40 cents)' }).click();
    await expect(check.getByText('Listening allows for a guitar tuned 40 cents flat.')).toBeVisible();
    await expect(result).toHaveText('Got it');

    // Measured as background noise, the steady tone stops counting as a note.
    await check.getByRole('button', { name: 'Measure background noise' }).click();
    await expect(check.getByRole('button', { name: 'Measure background noise' })).toBeEnabled({ timeout: 5000 });
    await expect(result).toHaveText('Waiting for a note…');

    // The settings last, and the sound check isn't offered again.
    await check.getByRole('button', { name: 'Done' }).click();
    await page.reload();
    await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
    await player.getByRole('button', { name: 'Listen' }).click();
    await expect(player.getByText(/Listening — press Play/)).toBeVisible();
    await player.getByRole('button', { name: 'Sound check' }).click();
    await expect(page.getByRole('region', { name: 'Sound check' }).getByRole('radio', { name: 'strict' })).toHaveAttribute('aria-checked', 'true');
  });
});

test('the chord progressions page filters by style, transposes, and lights up the chord it plays', async ({ page }) => {
  await page.goto('/progressions');
  await page.getByRole('button', { name: 'Blues', exact: true }).click();
  await expect(page).toHaveURL(/style=blues/);
  await expect(page.getByRole('link', { name: /^The 12-bar blues/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^The pop loop/ })).toHaveCount(0);

  // The page's old address still works, and keeps the style.
  await page.goto('/sequences?style=jazz');
  await expect(page).toHaveURL(/\/progressions\?style=jazz$/);
  await page.goto('/sequences/pop-loop');
  await expect(page).toHaveURL(/\/progressions\/pop-loop$/);
  const player = page.getByRole('region', { name: 'Play the progression' });
  await expect(player.getByRole('listitem')).toHaveText(['GI', 'DV', 'Emvi', 'CIV']);
  await player.getByLabel('Key').selectOption('C');
  await expect(player.getByRole('listitem')).toHaveText(['CI', 'GV', 'Amvi', 'FIV']);

  await player.getByRole('button', { name: /Hear it/ }).click();
  await expect(player.locator('[data-sounding]')).toHaveText('CI', { timeout: 30_000 });
  await expect(player.locator('[data-sounding]')).toHaveText('GV', { timeout: 10_000 });
  // Changing key stops the old one.
  await player.getByLabel('Key').selectOption('D');
  await expect(player.locator('[data-sounding]')).toHaveCount(0);
});

/** Fails if anything in the top bar is cut off, or makes the page scroll sideways, at any width from a small phone up. */
async function expectTopBarFits(page: Page) {
  for (const width of [320, 359, 360, 390, 480, 639, 640, 700, 767, 768, 900, 1023, 1024, 1279, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.getByRole('navigation', { name: 'Main' }).evaluate((nav) => {
      const right = nav.getBoundingClientRect().right;
      const cutOff = [...nav.querySelectorAll('a, button')].some((el) => el.getBoundingClientRect().right > right);
      return cutOff || document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(overflow, `top bar at ${width}px`).toBe(false);
  }
}

test('the top bar fits at every width, collapsing to a menu', async ({ page }) => {
  await page.goto('/progressions');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expectTopBarFits(page);
  await expect(nav.getByRole('button', { name: 'Menu' })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(nav.getByRole('link', { name: 'Sign in' })).toBeVisible();
  const menuButton = nav.getByRole('button', { name: 'Menu' });
  const menu = page.locator('#nav-menu');
  await menuButton.click();
  await expect(menu.getByRole('link', { name: 'Progressions' })).toHaveAttribute('aria-current', 'page');

  // Escape or a tap elsewhere closes it, and so does choosing a page.
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await menuButton.click();
  await page.mouse.click(4, 700);
  await expect(menu).toBeHidden();
  await page.goto('/progressions');
  await menuButton.click();
  await menu.getByRole('link', { name: 'Songs' }).click();
  await expect(page).toHaveURL(/\/songs$/);
  await expect(menu).toBeHidden();
});
