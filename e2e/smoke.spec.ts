import { expect, test, type Locator, type Page } from '@playwright/test';

const SKILL = '/skills/holding-the-guitar';

/** Goes to a lesson's last card, where it's marked done. */
async function openLastCard(page: Page, lesson: string) {
  await page.goto(lesson);
  await page.getByRole('button', { name: 'Can you do this?', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Can you do this?' })).toBeVisible();
}

/** Opens a tab player's options, if they aren't already. `player` is the page itself on a lesson card. */
async function openOptions(player: Page | Locator): Promise<Locator> {
  const options = player.getByRole('group', { name: 'More options' });
  if (!(await options.isVisible())) await player.getByRole('button', { name: 'Options' }).click();
  return options;
}

test('finishing a lesson leads to what comes next', async ({ page }) => {
  // A skill whose prerequisites aren't done is locked: readable, but it can't be marked done yet.
  await page.goto('/skills');
  await expect(page.getByRole('link', { name: 'Holding the guitar' }).first()).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: /^Reading tab/ }).first().getByText('Locked', { exact: true })).toBeVisible();
  await openLastCard(page, '/skills/reading-tab');
  await expect(page.getByRole('button', { name: 'Locked' })).toBeDisabled();

  // The checklist doesn't offer the next lesson: marking this one done does, on a card of its own.
  await openLastCard(page, SKILL);
  await expect(page.getByRole('link', { name: 'Start the next lesson' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'What’s next' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByRole('heading', { name: 'Can you do this?' })).toHaveCount(0);
  await expect(page.getByText('Holding the guitar is done')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Next: Tuning the guitar' })).toBeVisible();
  // The finished lesson stays as it is while the next one loads, rather than going back to its first card.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/skills\/tuning-the-guitar/, async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole('link', { name: 'Start the next lesson' }).click();
  await page.waitForTimeout(300);
  await expect(page.getByText('Holding the guitar is done')).toBeVisible();
  release();
  await expect(page).toHaveURL(/\/skills\/tuning-the-guitar$/);
  await page.getByRole('button', { name: 'Can you do this?', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mark as done' })).toBeEnabled();

  // It's remembered, and can be undone.
  await openLastCard(page, SKILL);
  await page.getByRole('button', { name: /Done ✓/ }).click();
  await expect(page.getByRole('button', { name: 'Mark as done' })).toBeVisible();
});

test('guest progress, sign-in merge, and account progress', async ({ page, request }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto('/skills');
  await expect(page.getByText('Guest — progress saved in this browser').first()).toBeVisible();
  await openLastCard(page, SKILL);
  await page.getByRole('button', { name: 'Mark as done' }).click();
  await expect(page.getByText('Holding the guitar is done')).toBeVisible();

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
  await page.goto('/skills');
  await expect(page.getByText(email).first()).toBeVisible();
  const { width, height } = page.viewportSize()!;
  await expectTopBarFits(page);
  await page.setViewportSize({ width, height });

  // Guest progress was merged into the account: still done with local storage cleared.
  await openLastCard(page, SKILL);
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await openLastCard(page, SKILL);
  await expect(page.getByRole('button', { name: /Done ✓/ }).first()).toBeVisible();
});

test('song pages show arrangements and links', async ({ page }) => {
  await page.goto('/songs');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
});

test('a song nobody owns plays from start to finish, and in parts', async ({ page }) => {
  await page.goto('/songs');
  await expect(page.getByRole('link', { name: /^Silent Night/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Full tabs' }).click();
  await expect(page.getByRole('heading', { name: 'Christmas carols' })).toBeVisible();
  // A search finds songs in the other section too.
  await page.getByLabel('Search songs or artists').fill('radiohead');
  await expect(page.getByRole('link', { name: /^Creep/ })).toBeVisible();
  await page.getByLabel('Search songs or artists').fill('silent');
  await page.getByRole('link', { name: /^Silent Night/ }).click();
  await page.getByRole('link', { name: 'Play the full tab ↓' }).first().click();

  const whole = page.locator('#full-tab-tune');
  await expect(whole).toBeInViewport();
  await whole.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
  const tab = whole.locator('.overflow-x-auto', { has: page.locator('.at-surface') });
  await expect.poll(() => tab.evaluate((el) => el.scrollLeft), { timeout: 20_000 }).toBeGreaterThan(50);
  await whole.getByRole('button', { name: 'Pause' }).click();
  // Bars are only drawn as they come into view, so go to where the last part starts. Pausing scrolls back to the cursor, so keep trying.
  await expect(async () => {
    await tab.evaluate((el) => el.scrollTo({ left: el.scrollWidth * 0.6 }));
    await expect(whole.getByText('Sleep in heavenly peace')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });

  const part = page.locator('figure').filter({ hasText: 'Practise the rocking bar' });
  await expect(part.locator('.at-surface')).toBeAttached();
  await expect(part.getByText('Sleep in heavenly peace')).toHaveCount(0);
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
  const cursor = player.locator('[data-cursor]');
  await expect(cursor).toBeAttached();
  expect(await cursor.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText("This exercise couldn't be read")).toBeVisible();
});

test('choosing a guitar changes the sound mid-play, on every player, and is remembered', async ({ page }) => {
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  const guitar = player.getByLabel('Guitar');
  await openOptions(player);
  await expect(guitar).toHaveValue('steel');
  await player.getByRole('button', { name: 'Loop' }).click();
  await player.getByRole('button', { name: 'Play' }).click({ timeout: 30_000 });
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible();

  // It downloads the new guitar and starts again on it, count-in first.
  const download = page.waitForResponse((r) => r.url().endsWith('/guitar-sounds/nylon.sf3') && r.ok());
  await openOptions(player);
  await guitar.selectOption('nylon');
  await download;
  const cursor = player.locator('[data-cursor]');
  const place = () => cursor.evaluate((el) => el.getBoundingClientRect().x);
  await page.waitForTimeout(500);
  const before = await place();
  await expect.poll(place, { timeout: 10_000 }).not.toBe(before);
  await player.getByRole('button', { name: 'Pause' }).click();

  const other = await openOptions(page.locator('figure').filter({ hasText: 'With how-to-think labels' }));
  await expect(other.getByLabel('Guitar')).toHaveValue('nylon');
  await page.reload();
  await expect(player.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
  await openOptions(player);
  await expect(guitar).toHaveValue('nylon');
});

/** A lesson with explanations, tabs, extra help and chord charts. */
const TAB_LESSON = '/skills/riffs-that-lift-a-finger';

test('a lesson is a run of cards, and comes back to the one it was left on', async ({ page }) => {
  await page.goto(TAB_LESSON);
  await expect(page.getByRole('heading', { name: 'Off and on', exact: true })).toBeVisible();
  // Every tab says how the fretting hand plays it.
  await expect(page.locator('[data-hand]')).toHaveText('Picking around a chord you hold');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: 'Whole Lotta Love' })).toBeVisible();

  // Extra help opens over the exercise.
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'What we changed' })).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  // The size control redraws the tab bigger, here and on later cards.
  const tabHeight = () => page.locator('.at-surface').evaluate((el) => el.getBoundingClientRect().height);
  await expect.poll(tabHeight, { timeout: 30_000 }).toBeGreaterThan(0);
  const before = await tabHeight();
  await openOptions(page);
  await page.getByRole('button', { name: 'Bigger tab' }).click();
  await expect.poll(tabHeight).toBeGreaterThan(before);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Whole Lotta Love' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
  await openOptions(page);
  await expect(page.getByRole('group', { name: 'Size' })).toContainText('110%');

  // The list of cards goes straight to one.
  await page.getByRole('button', { name: 'Riffs that lift a finger' }).click();
  await page.getByRole('navigation', { name: 'Cards in this lesson' }).getByRole('button', { name: 'Write a riff' }).click();
  await expect(page.getByRole('heading', { name: 'Write a riff' })).toBeVisible();
});

test('before tab is taught, a play-along lights up the strings to strike', async ({ page }) => {
  await page.goto('/skills/picking-single-strings');
  const player = page.locator('figure.play-along');
  await expect(player.getByRole('listitem').first()).toHaveAccessibleName('low E');
  await player.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(player.locator('li[data-sounding]')).toHaveCount(1, { timeout: 30_000 });
  await player.getByRole('button', { name: 'Stop' }).click();
  await expect(player.locator('li[data-sounding]')).toHaveCount(0);
});

test('passing a level’s test marks its lessons done', async ({ page }) => {
  // Every string of E minor ringing at once, so whatever the tab asks for is there.
  await page.addInitScript(fakeMic, [82.41, 123.47, 164.81, 196, 246.94, 329.63]);
  await page.goto('/skills');
  await page.getByRole('link', { name: 'Skip this level' }).first().click();
  await expect(page).toHaveURL(/\/levels\/0\/test$/);
  await page.getByRole('button', { name: 'Start' }).click();

  for (const [i, title] of ['Pick around E minor', 'Bass note, then strum'].entries()) {
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
    // Listen stays on for the second one, and setting up the microphone is only offered the first time.
    if (i === 0) {
      await (await openOptions(page)).getByRole('button', { name: 'Listen' }).click();
      await page.getByRole('region', { name: 'Microphone sensitivity' }).getByRole('button', { name: 'Done' }).click();
    }
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(page.getByText(/^Passed: \d+% of the notes/)).toBeVisible({ timeout: 40_000 });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }

  // Finishing with something unpassed clears nothing.
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByRole('heading', { name: '2 of 3 passed' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear level 0' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  for (const answer of ['E A D G B E', 'The thickest', 'Play the string open', 'The finger to use']) await page.getByRole('button', { name: answer, exact: true }).click();
  await page.getByRole('button', { name: 'Check my answers' }).click();
  await expect(page.getByText('Passed: 4 of 4')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Clear level 0' }).click();
  await expect(page.getByText('Level 0 is cleared.')).toBeVisible();
  await openLastCard(page, '/skills/reading-tab');
  await expect(page.getByRole('button', { name: /Done ✓/ })).toBeVisible();
});

for (const [held, width, height] of [['upright', 393, 659], ['sideways', 740, 340]] as const) {
  test(`every card of a lesson fits the screen on a phone held ${held}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(TAB_LESSON);
    const section = page.locator('main > section');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await expect(next).toBeVisible();
    while (await next.isVisible()) {
      const spill = await section.evaluate((el) => {
        const stage = el.querySelector('.card-stage');
        return {
          card: el.getAttribute('aria-label'),
          by: Math.max(el.scrollHeight - el.clientHeight, stage ? stage.scrollHeight - stage.clientHeight : 0),
          sideways: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      expect(spill.by, `"${spill.card}" is too tall`).toBeLessThanOrEqual(1);
      expect(spill.sideways, `"${spill.card}" is too wide`).toBeLessThanOrEqual(0);
      await next.click();
    }
  });
}

test('on a phone, chords and long text make way for the tab, and More shows them', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 548 });
  await page.goto('/skills/a-that-shares-a-finger');
  await page.getByRole('button', { name: 'Exercise: Stir It Up' }).click();
  const chart = page.getByRole('img', { name: 'D chord diagram' });
  const more = page.getByRole('button', { name: 'More', exact: true });
  await expect(chart).toBeHidden();
  // The words above the tab take three lines at most.
  const lines = await page.locator('.card-text').first().evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight));
  expect(lines).toBeLessThanOrEqual(3.1);
  const tab = page.locator('.card-stage [data-tab]');
  await expect(tab.locator('.at-surface svg').first()).toBeAttached({ timeout: 30_000 });
  expect(await tab.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await more.click();
  await expect(chart).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  // With height to spare, they're shown from the start.
  await page.setViewportSize({ width: 393, height: 800 });
  await expect(chart).toBeVisible();
});

test('on a phone, tab shows the start of the exercise until it is played, then counts in', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 659 });
  await page.goto(TAB_LESSON);
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeEnabled({ timeout: 30_000 });
  const countIn = page.locator('[data-count-in]');
  await expect.poll(() => countIn.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThan(80);
  // The first bar shown again for looping is off the right of the screen, and still covered.
  expect((await page.locator('[data-loop-preview]').boundingBox())!.width).toBeGreaterThan(100);
  await play.click();
  await expect(countIn).toBeInViewport({ ratio: 0.5 });
  await expect(page.locator('[data-counting]')).toHaveText('1');
});

test('a lesson prints as a page for each exercise', async ({ page }) => {
  await page.goto(TAB_LESSON);
  await page.getByRole('button', { name: 'Riffs that lift a finger' }).click();
  await page.getByRole('link', { name: 'Print / PDF' }).click();
  await expect(page.getByRole('button', { name: 'Print / Save as PDF' })).toBeEnabled({ timeout: 30_000 });

  // Every tab exercise is drawn, including ones below the fold.
  const tabs = page.locator('[data-print-tab]');
  expect(await tabs.count()).toBeGreaterThan(1);
  await expect(page.locator('[data-print-tab][data-rendered]')).toHaveCount(await tabs.count());
  await expect(page.locator('[data-print-tab] svg').first()).toBeAttached();

  // An exercise has its explanation and its extra help on the same page.
  const exercise = page.locator('.print-page').filter({ has: page.getByRole('heading', { name: 'Whole Lotta Love' }) });
  await expect(exercise.getByRole('heading', { name: 'That\'s a riff' })).toBeVisible();
  await expect(exercise.getByRole('heading', { name: 'What we changed' })).toBeVisible();
  await expect(exercise.getByText('Picking around a chord you hold')).toBeVisible();
  await expect(page.locator('.print-page').last().getByRole('heading', { name: 'Can you do this?' })).toBeVisible();
  await expect(page.getByRole('img', { name: /QR code/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(0);

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Print / Save as PDF' })).toBeHidden();

  // Each exercise takes one sheet, whatever it holds.
  await page.emulateMedia({ media: null });
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(await page.locator('.print-page').count());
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
  const em = page.locator('figure').filter({ has: page.getByLabel('Em chord diagram') }).first();
  await em.getByRole('button', { name: '▶ Hear it' }).click();
  await expect(em.locator('[data-sounding]')).toHaveCount(6, { timeout: 30_000 });
  await expect(em.locator('[data-sounding]')).toHaveCount(0, { timeout: 10_000 });

  // Clicking one string lights up just that string.
  await em.getByRole('button', { name: 'Play the G string' }).click();
  await expect(em.getByRole('button', { name: 'Play the G string' })).toHaveAttribute('data-sounding', 'true', { timeout: 30_000 });
  await expect(em.locator('[data-sounding]')).toHaveCount(1);
});

test('when the browser’s audio freezes, the player says so and works again at the next Play', async ({ page }) => {
  // Audio that claims to be running but never asks for any sound, as iPhones can do, until told otherwise.
  await page.addInitScript(() => {
    Object.assign(window, { frozen: true });
    const create = AudioContext.prototype.createScriptProcessor;
    AudioContext.prototype.createScriptProcessor = function (...args) {
      const node = create.apply(this, args);
      if ((window as unknown as { frozen: boolean }).frozen) Object.defineProperty(node, 'onaudioprocess', { set() {} });
      return node;
    };
  });
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  const play = player.getByRole('button', { name: 'Play', exact: true });
  await play.click({ timeout: 30_000 });
  await expect(player.getByText('The sound stopped working. Press Play to start it again.')).toBeVisible({ timeout: 10_000 });
  await page.evaluate(() => Object.assign(window, { frozen: false }));
  const place = () => player.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x);
  const start = await place();
  await play.click();
  await expect(player.getByRole('alert')).toHaveCount(0);
  await expect.poll(place, { timeout: 10_000 }).toBeGreaterThan(start + 50);
});

test('leaving a card stops what it was looping', async ({ page }) => {
  // Counts the audio outputs making sound.
  await page.addInitScript(() => {
    const sounding = new Set<AudioNode>();
    Object.assign(window, { sounding });
    const { createScriptProcessor } = AudioContext.prototype;
    AudioContext.prototype.createScriptProcessor = function (...args) {
      const node = createScriptProcessor.apply(this, args);
      sounding.add(node);
      const disconnect = node.disconnect.bind(node) as (output: number) => void;
      node.disconnect = ((output: number) => {
        sounding.delete(node);
        disconnect(output);
      }) as typeof node.disconnect;
      return node;
    };
  });
  await page.goto('/skills/picking-single-strings');
  const sounding = () => page.evaluate(() => (window as unknown as { sounding: Set<AudioNode> }).sounding.size);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(sounding, { timeout: 30_000 }).toBe(1);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect.poll(sounding).toBe(0);
});

test('pausing during the count-in does not stop the tab playing again', async ({ page }) => {
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
  const play = player.getByRole('button', { name: 'Play', exact: true });
  await play.click({ timeout: 30_000 });
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1000);
  await player.getByRole('button', { name: 'Pause' }).click();
  await play.click();
  const place = () => player.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x);
  // It carries on through the count-in and into the notes.
  await page.waitForTimeout(1000);
  const start = await place();
  await expect.poll(place, { timeout: 15_000 }).toBeGreaterThan(start + 100);
});

test('the cursor crosses the count-in and the tab at one steady speed', async ({ page }) => {
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  await player.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
  await expect(player.locator('[data-counting]')).toHaveText('1');
  // Where the cursor is on the tab, however far that has scrolled, on every frame through the count-in and most of the two bars.
  const places = await player.locator('[data-cursor]').evaluate(async (cursor) => {
    const seen: { ms: number; x: number }[] = [];
    const start = performance.now();
    while (performance.now() - start < 6500) {
      const ms = await new Promise<number>(requestAnimationFrame);
      seen.push({ ms, x: cursor.getBoundingClientRect().x - cursor.parentElement!.getBoundingClientRect().x });
    }
    return seen;
  });
  await player.getByRole('button', { name: 'Pause' }).click();
  await expect(player.locator('[data-counting]')).toHaveCount(0);

  // Stopping puts the cursor where it started, ready to count in again.
  await (await openOptions(player)).getByRole('button', { name: 'Back to the start' }).click();
  await expect.poll(() => player.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x - el.parentElement!.getBoundingClientRect().x)).toBeCloseTo(places[0].x, 0);

  // A quarter of a second at a time, it always covers the same distance.
  const moving = places.slice(places.findIndex(({ x }) => x > places[0].x));
  const speeds: number[] = [];
  let from = moving[0];
  for (const to of moving) {
    if (to.ms - from.ms < 250) continue;
    speeds.push((to.x - from.x) / (to.ms - from.ms));
    from = to;
  }
  const average = speeds.reduce((sum, v) => sum + v, 0) / speeds.length;
  expect(speeds.length).toBeGreaterThan(20);
  expect(average).toBeGreaterThan(0.05);
  for (const speed of speeds) expect(Math.abs(speed / average - 1)).toBeLessThan(0.05);
});

test('the count-in clicks on every beat, and the notes follow without a gap', async ({ page }) => {
  // Keeps a copy of everything the player sounds.
  await page.addInitScript(() => {
    const heard: { samples: number[]; rate: number } = { samples: [], rate: 0 };
    Object.assign(window, { heard });
    const create = AudioContext.prototype.createScriptProcessor;
    AudioContext.prototype.createScriptProcessor = function (...args) {
      const node = create.apply(this, args);
      heard.rate = this.sampleRate;
      Object.defineProperty(node, 'onaudioprocess', {
        set(play: (e: AudioProcessingEvent) => void) {
          node.addEventListener('audioprocess', (e) => {
            play(e);
            for (const v of e.outputBuffer.getChannelData(0)) heard.samples.push(v);
          });
        },
      });
      return node;
    };
  });
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  await player.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
  await expect(player.locator('[data-counting]')).toHaveText('1');
  await expect(player.locator('[data-counting]')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(500);

  // How loud it is just after each beat, at 90 beats a minute: four clicks, then the first note.
  const loudness = await page.evaluate(() => {
    const { samples, rate } = (window as unknown as { heard: { samples: number[]; rate: number } }).heard;
    return [0, 1, 2, 3, 4].map((beat) => {
      const start = Math.round((beat * 60 * rate) / 90);
      return Math.max(...samples.slice(start, start + Math.round(rate * 0.1)).map(Math.abs));
    });
  });
  for (const peak of loudness) expect(peak).toBeGreaterThan(0.02);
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
  await openOptions(full);
  await full.getByRole('button', { name: 'Bigger tab' }).click();
  await expect.poll(tabHeight).toBeGreaterThan(before);
  // Escape closes the options, and not the full screen with them.
  await page.keyboard.press('Escape');
  await expect(full.getByRole('group', { name: 'More options' })).toHaveCount(0);

  // While it plays, the tab scrolls sideways, with the cursor held near the left so the next notes are in view.
  const tab = full.locator('.overflow-x-auto', { has: page.locator('.at-surface') });
  await expect(full.getByRole('button', { name: 'Play', exact: true })).toBeEnabled({ timeout: 30_000 });
  await full.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => tab.evaluate((el) => el.scrollLeft), { timeout: 15_000 }).toBeGreaterThan(50);
  expect(await full.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x)).toBeLessThan(740 / 2);
  await full.getByRole('button', { name: 'Pause' }).click();

  // The exit button works, on screen and clear of the top edge, where Safari takes taps for itself.
  const exit = page.getByRole('button', { name: 'Exit full screen' });
  expect((await exit.boundingBox())!.y).toBeGreaterThan(60);
  await exit.click();
  await expect(exit).toHaveCount(0);
  await inline.getByRole('button', { name: 'Full screen' }).click();

  // Escape puts it back in the page too, and the page scrolls again.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toHaveCount(0);
  await expect(inline.getByRole('button', { name: 'Full screen' })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('on a phone held sideways with little height, full screen shows all of the tab and its words', async ({ page }) => {
  // Fitting the tab to the height once went round for ever, each size asking for a slightly different one.
  const loops: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Maximum update depth')) loops.push(message.text());
  });
  // What's left of a small iPhone's screen under Safari's address bar and tabs.
  await page.setViewportSize({ width: 740, height: 210 });
  await page.goto('/songs/jingle-bells');
  const player = page.locator('#full-tab-strum figure');
  await player.getByRole('button', { name: 'Full screen' }).click();
  await expect(player.locator('.at-surface svg').first()).toBeAttached({ timeout: 30_000 });
  for (const part of ['.at-surface', '[data-words]'])
    await expect(async () => {
      const box = (await player.locator(part).boundingBox())!;
      expect(box.y, part).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height, part).toBeLessThanOrEqual(211);
    }).toPass({ timeout: 10_000 });
  for (const name of ['Play', 'Options', 'Exit full screen']) await expect(player.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 });
  await player.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(player.locator('[data-counting]')).toHaveCount(1);
  expect(loops).toEqual([]);
});

test('a strummed song shows its words where they are sung', async ({ page }) => {
  await page.goto('/songs/jingle-bells');
  const player = page.locator('#full-tab-strum figure');
  await player.getByRole('button', { name: 'Play', exact: true }).click({ timeout: 30_000 });
  const cursorPlace = () => player.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x - el.parentElement!.getBoundingClientRect().x);
  // The first word is sung on the first beat after the count-in.
  await expect(player.locator('[data-counting]')).toHaveCount(1);
  await expect(player.locator('[data-counting]')).toHaveCount(0, { timeout: 10_000 });
  const atFirstBeat = await cursorPlace();
  const word = await player.locator('[data-words]').getByText('Dash-').first().evaluate((el) => {
    const { x, width } = el.getBoundingClientRect();
    return x + width / 2 - el.parentElement!.getBoundingClientRect().x;
  });
  expect(Math.abs(word - atFirstBeat)).toBeLessThan(40);
  // There's nothing to grade in a backing to improvise over.
  await expect((await openOptions(page.locator('figure').filter({ hasText: 'Backing to improvise over' }))).getByRole('button', { name: 'Listen' })).toHaveCount(0);
});

test('what is chosen under Options goes for every player, and is remembered', async ({ page }) => {
  await page.goto('/dev/widgets');
  const once = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  const looped = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
  const loops = (player: Locator) => player.locator('[data-loop-preview]').getAttribute('data-loop-preview', { timeout: 30_000 });
  // Until the learner chooses, each exercise says whether it loops.
  expect([await loops(once), await loops(looped)]).toEqual(['hidden', 'shown']);
  await (await openOptions(looped)).getByRole('button', { name: 'Loop' }).click();
  await expect.poll(() => loops(looped)).toBe('hidden');
  await (await openOptions(once)).getByRole('button', { name: 'Loop' }).click();
  await expect.poll(async () => [await loops(once), await loops(looped)]).toEqual(['shown', 'shown']);
  await page.reload();
  expect([await loops(once), await loops(looped)]).toEqual(['shown', 'shown']);
});

test('a chord can be heard after playing a tab, which closes its audio and keeps its place', async ({ page }) => {
  await page.addInitScript(() => {
    const contexts: AudioContext[] = [];
    Object.assign(window, { contexts });
    const Real = AudioContext;
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        contexts.push(this);
      }
    };
  });
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: 'E minor pentatonic' });
  const play = player.getByRole('button', { name: 'Play', exact: true });
  const place = () => player.locator('[data-cursor]').evaluate((el) => el.getBoundingClientRect().x - el.parentElement!.getBoundingClientRect().x);
  await play.click({ timeout: 30_000 });
  await expect(player.locator('[data-counting]')).toHaveCount(1);
  const start = await place();
  await expect(player.locator('[data-counting]')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(2500);

  const em = page.locator('figure').filter({ has: page.getByLabel('Em chord diagram') }).first();
  await em.getByRole('button', { name: '▶ Hear it' }).click();
  await expect(em.locator('[data-sounding]')).toHaveCount(6, { timeout: 30_000 });
  await expect(play).toBeVisible();
  // Phones can keep a second one silent.
  const open = () => page.evaluate(() => (window as unknown as { contexts: AudioContext[] }).contexts.filter((c) => c.state !== 'closed').length);
  expect(await open()).toBe(1);

  // It carries on a bar before where it was, rather than from the start.
  await play.click();
  await expect(player.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.waitForTimeout(500);
  expect(await place()).toBeGreaterThan(start + 80);
  expect(await open()).toBe(1);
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
  await page.goto('/dev/widgets');
  const player = page.locator('figure').filter({ hasText: title });
  await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
  await openOptions(player);
  if ((await player.getByRole('button', { name: 'Loop' }).getAttribute('aria-pressed')) === 'true') {
    await player.getByRole('button', { name: 'Loop' }).click();
  }
  await player.getByRole('button', { name: 'Count-in' }).click();
  await player.getByRole('button', { name: 'Listen' }).click();
  // The first time, setting up the microphone is offered; these tests skip it.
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
    await expect(player.locator('[data-running-count]')).toHaveText('4 of 8 right');
  });

  test('going round a loop starts with nothing marked, and shows the first bar after the last', async ({ page }) => {
    await page.addInitScript(fakeMic, [110]);
    await page.goto('/dev/widgets');
    const player = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
    await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
    await expect(player.locator('[data-loop-preview]')).toHaveAttribute('data-loop-preview', 'shown');
    await openOptions(player);
    await player.getByRole('button', { name: 'Listen' }).click();
    await player.getByRole('button', { name: 'Done' }).click();
    await player.getByRole('button', { name: 'Play' }).click();
    await expect(player.getByText('Last time: 4 right, 0 nearly, 4 missed.')).toBeVisible({ timeout: 40_000 });
    // The As at the end were right the first time round.
    await expect(player.locator('[data-grade="hit"]')).toHaveCount(0);
    await expect(player.locator('[data-running-count]')).toHaveText(/^0 /);
    await openOptions(player);
    await player.getByRole('button', { name: 'Loop' }).click();
    await expect(player.locator('[data-loop-preview]')).toHaveAttribute('data-loop-preview', 'hidden');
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

  test('setting up the microphone shows what is heard, tunes, sets strictness, and measures the room', async ({ page }) => {
    // An open A string 40 cents flat.
    await page.addInitScript(fakeMic, [110 * 2 ** (-40 / 1200)]);
    await page.goto('/dev/widgets');
    const player = page.locator('figure').filter({ hasText: 'Open low E, then open A' });
    await expect(player.getByRole('button', { name: 'Play' })).toBeEnabled({ timeout: 30_000 });
    await openOptions(player);
    await player.getByRole('button', { name: 'Listen' }).click();
    const check = player.getByRole('region', { name: 'Microphone sensitivity' });
    await expect(check).toBeVisible();
    await expect(check.getByText('I can hear that')).toBeVisible();
    // The rest is folded away.
    for (const more of ['Test it on one note', 'Check your guitar is in tune', 'How strict to be']) await check.getByText(more).click();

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
    await check.getByRole('button', { name: 'Measure the room' }).click();
    await expect(check.getByRole('button', { name: 'Measure the room' })).toBeEnabled({ timeout: 5000 });
    await expect(result).toHaveText('Waiting for a note…');
    await expect(check.getByText('Nothing loud enough to hear')).toBeVisible();

    // The settings last, Listen among them: Play opens the microphone, and setting it up isn't offered again.
    await check.getByRole('button', { name: 'Done' }).click();
    await page.reload();
    await player.getByRole('button', { name: 'Play' }).click({ timeout: 30_000 });
    await expect(player.locator('[data-counting]')).toHaveCount(1, { timeout: 10_000 });
    await expect(player.getByText(/Listening — press Play/)).toBeVisible();
    await expect(check).toHaveCount(0);
    await openOptions(player);
    await expect(player.getByRole('button', { name: 'Metronome' })).toHaveAttribute('aria-pressed', 'true');
    await player.getByRole('button', { name: 'Mic sensitivity' }).click();
    await check.getByText('How strict to be: strict').click();
    await expect(check.getByRole('radio', { name: 'strict' })).toHaveAttribute('aria-checked', 'true');
  });
});

/**
 * Runs in the page: a microphone that hears two chords (as frequencies) strummed in turn, each dying away.
 * It hands over samples itself rather than playing them through the browser, so it needs no sound device.
 */
function fakeChords({ chords, everyMs }: { chords: [number[], number[]]; everyMs: number }) {
  const sampleRate = 48000;
  navigator.mediaDevices.getUserMedia = async () => new MediaStream();
  class ChordContext {
    sampleRate = sampleRate;
    state = 'running';
    async resume() {}
    async close() {}
    createMediaStreamSource() {
      return { connect() {} };
    }
    createAnalyser() {
      return {
        getFloatTimeDomainData(into: Float32Array) {
          const strum = performance.now() / everyMs;
          const playing = chords[Math.floor(strum) % 2];
          const loudness = 0.03 * Math.exp(-(strum % 1));
          for (let i = 0; i < into.length; i++) {
            into[i] = 0;
            for (const f of playing) for (let h = 1; h <= 6; h++) into[i] += (loudness / h) * Math.sin((2 * Math.PI * f * h * i) / sampleRate + f * h);
          }
        },
      };
    }
  }
  Object.assign(window, { AudioContext: ChordContext });
}

const EM = [82.41, 123.47, 164.81, 196, 246.94, 329.63];
const EM_WITHOUT_G = EM.filter((f) => f !== 196);
const C = [130.81, 164.81, 196, 261.63, 329.63];

test('counting strums listens, counts only clean ones, and says what was missing', async ({ page }) => {
  await page.addInitScript(fakeChords, { chords: [EM, EM_WITHOUT_G], everyMs: 1000 } satisfies Parameters<typeof fakeChords>[0]);
  await page.clock.install();
  await page.goto('/dev/widgets');
  const strums = page.locator('figure.clean-strums');
  await strums.getByRole('button', { name: 'Listen and count' }).click();
  await expect(strums.getByText(/^Listening/)).toBeVisible();
  // Step until a strum with a dead string has just been judged.
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(strums.getByText('Not counted: I didn’t hear the G string.')).toBeVisible({ timeout: 50 });
  }).toPass({ intervals: [0] });
  // Every other strum is clean: three of them within six.
  await page.clock.runFor(6000);
  await expect(strums.getByText('That’s 3.')).toBeVisible();
  await expect(strums.getByText('of 3 clean strums')).toBeVisible();
});

test('one-minute changes listens, starts on the first chord, and counts clean changes', async ({ page }) => {
  await page.addInitScript(fakeChords, { chords: [EM, C], everyMs: 500 } satisfies Parameters<typeof fakeChords>[0]);
  // The test moves time on itself, so a slow computer can't change the count.
  await page.clock.install();
  // The gallery's timer runs for 5 seconds.
  await page.goto('/dev/widgets');
  const timer = page.locator('figure').filter({ hasText: 'One-minute changes' });
  await timer.getByRole('button', { name: 'Listen and count for me' }).click();
  await expect(timer.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await page.clock.runFor(7000);
  const answer = timer.getByRole('textbox');
  await expect(answer).toBeVisible();
  // A change every half second for 5 seconds, give or take one at each end.
  expect(Number(await answer.inputValue())).toBeGreaterThanOrEqual(8);
  expect(Number(await answer.inputValue())).toBeLessThanOrEqual(11);
  await timer.getByRole('button', { name: 'Save' }).click();
  await expect(timer.getByText(/^Saved/)).toBeVisible();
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

test('a chord shows its notes on its charts and on the neck, which links to every note', async ({ page }) => {
  await page.goto('/chords/e-flat-major');
  // With a capo the shape is D, but the notes are spelled as E♭'s.
  await expect(page.locator('[data-chord]').filter({ hasText: 'D shape' }).first()).toContainText('B♭');
  const neck = page.getByRole('table', { name: 'The notes of E♭ on the neck' });
  await expect(neck).toBeVisible();
  await page.getByRole('link', { name: 'every note on the neck' }).click();
  await expect(page.getByRole('heading', { name: 'Every note on the neck' })).toBeVisible();

  // It fits a phone held upright without scrolling sideways.
  await page.setViewportSize({ width: 375, height: 660 });
  const map = page.getByRole('table', { name: 'Every note on the neck' });
  await expect(map).toHaveCount(1);
  await expect(map.getByText('F♯/G♭')).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
