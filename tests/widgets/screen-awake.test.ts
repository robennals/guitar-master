import { afterEach, expect, test, vi } from 'vitest';
import { keepScreenAwake } from '@/widgets/screen-awake';

function stubBrowser() {
  const locks: { released: boolean; release: () => Promise<void> }[] = [];
  const request = vi.fn(async () => {
    const lock = { released: false, release: async () => { lock.released = true; } };
    locks.push(lock);
    return lock;
  });
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  vi.stubGlobal('document', page);
  vi.stubGlobal('navigator', { wakeLock: { request } });
  return { locks, request, page };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

afterEach(() => vi.unstubAllGlobals());

test('the screen stays on until everything that wants it has finished', async () => {
  const { locks, request } = stubBrowser();
  const [a, b] = [keepScreenAwake(), keepScreenAwake()];
  await settled();
  expect(request).toHaveBeenCalledTimes(1);
  a();
  a();
  expect(locks[0].released).toBe(false);
  b();
  expect(locks[0].released).toBe(true);
});

test('it is asked for again after the page was hidden, which lets the screen sleep', async () => {
  const { locks, request, page } = stubBrowser();
  const release = keepScreenAwake();
  await settled();
  locks[0].released = true;
  page.dispatchEvent(new Event('visibilitychange'));
  await settled();
  expect(request).toHaveBeenCalledTimes(2);
  release();
});

test('finishing while the browser is still deciding leaves nothing on, and a refusal is asked again at the next tap', async () => {
  const { locks, request, page } = stubBrowser();
  keepScreenAwake()();
  await settled();
  expect(locks[0].released).toBe(true);

  request.mockRejectedValueOnce(new Error('low power mode'));
  const release = keepScreenAwake();
  await settled();
  page.dispatchEvent(new Event('pointerdown'));
  await settled();
  expect(request).toHaveBeenCalledTimes(3);
  release();
});
