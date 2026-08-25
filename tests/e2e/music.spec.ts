import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { disableImmersiveApis, startGame } from './helpers';

type DebugState = { state: string; mode: string | null; desiredMusicState: string; trackId: string | null; generation: number; activeChannels: number; loadedTracks: string[]; loadErrors: string[]; contextState: string; position: number; masterGain: number; normalGain: number; pendingGameplayTransition: boolean };
type LifecycleState = { contextState: string; unlocked: boolean; fullscreen: boolean; autoplayAttempted: boolean; autoplaySucceeded: boolean; autoplayBlocked: boolean };
const shortMenuTrack = readFileSync(new URL('../fixtures/open-short.ogg', import.meta.url));
const productionMenuTrack = readFileSync(new URL('../../public/assets/audio/music/open.ogg', import.meta.url));
const state = (page: Page): Promise<DebugState | undefined> => page.evaluate(() => (globalThis as typeof globalThis & { __OPEN_LINK_MUSIC__?: DebugState }).__OPEN_LINK_MUSIC__);
const lifecycle = (page: Page): Promise<LifecycleState | undefined> => page.evaluate(() => (globalThis as typeof globalThis & { __OPEN_LINK_AUDIO__?: LifecycleState }).__OPEN_LINK_AUDIO__);
const rejectFirstAutoplay = async (page: Page): Promise<void> => { await page.addInitScript(() => {
  const AudioContextConstructor = globalThis.AudioContext ?? (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return;
  const nativeResume = AudioContextConstructor.prototype.resume; let first = true;
  AudioContextConstructor.prototype.resume = function resume(this: AudioContext): Promise<void> {
    if (first) { first = false; return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError')); }
    return nativeResume.call(this);
  };
}); };
const expectHealthy = async (page: Page, mode: 'menu' | 'gameplay'): Promise<void> => {
  await expect.poll(async () => (await state(page))?.state, { timeout: 15_000 }).toBe('playing');
  await expect.poll(async () => (await state(page))?.mode, { timeout: 15_000 }).toBe(mode);
  await expect.poll(async () => (await state(page))?.activeChannels).toBe(1);
  await expect.poll(async () => (await state(page))?.contextState).toBe('running');
  const debug = await state(page);
  expect(debug?.mode).toBe(mode);
  expect(debug?.contextState).toBe('running');
  expect(debug?.loadErrors).toEqual([]);
  expect(debug?.trackId).toMatch(mode === 'menu' ? /^open$/ : /^(1|2|3)$/);
};

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Music lifecycle runs in both desktop browser engines');
  await disableImmersiveApis(page);
  await page.route('**/assets/audio/music/open.ogg', (route) => route.fulfill({ status: 200, contentType: 'audio/ogg', body: shortMenuTrack }));
});

test('initial load fetches only the menu track before START', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/assets/audio/music/')) requests.push(request.url()); });
  await page.goto('./');
  await expect.poll(async () => (await state(page))?.loadedTracks).toEqual(['open']);
  expect(requests.filter((url) => url.endsWith('.ogg')).map((url) => url.split('/').at(-1)).sort()).toEqual(['open.ogg']);
});

test('allowed autoplay simulation starts one menu source without interaction', async ({ page }) => {
  await page.addInitScript(() => {
    const AudioContextConstructor = globalThis.AudioContext ?? (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) return;
    AudioContextConstructor.prototype.resume = () => Promise.resolve();
    Object.defineProperty(AudioContextConstructor.prototype, 'state', { configurable: true, get: () => 'running' });
  });
  await page.goto('./'); await expect.poll(async () => (await lifecycle(page))?.autoplaySucceeded, { timeout: 15_000 }).toBe(true);
  expect(await lifecycle(page)).toMatchObject({ autoplayAttempted: true, autoplaySucceeded: true, autoplayBlocked: false, unlocked: true });
  const debug = await state(page); expect(debug?.mode).toBe('menu'); expect(debug?.trackId).toBe('open'); expect(debug?.activeChannels).toBe(1);
});

test('native browser autoplay policy is classified without an unhandled error', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message)); await page.goto('./');
  await expect.poll(async () => { const audio = await lifecycle(page); return audio?.autoplaySucceeded || audio?.autoplayBlocked; }, { timeout: 15_000 }).toBe(true);
  const audio = await lifecycle(page); const music = await state(page);
  if (audio?.autoplaySucceeded) { expect(audio.unlocked).toBe(true); expect(music?.activeChannels).toBe(1); }
  else { expect(audio).toMatchObject({ autoplayBlocked: true, unlocked: false }); expect(music?.activeChannels ?? 0).toBe(0); }
  expect(errors).toEqual([]);
});

test('rejected autoplay stays pending and Settings recovers with one click', async ({ page }) => {
  await rejectFirstAutoplay(page); const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./'); await expect.poll(async () => (await lifecycle(page))?.autoplayBlocked).toBe(true);
  expect((await state(page))?.activeChannels ?? 0).toBe(0); await page.getByTestId('menu-settings-button').click(); await expectHealthy(page, 'menu');
  expect(await lifecycle(page)).toMatchObject({ autoplayAttempted: true, autoplaySucceeded: false, autoplayBlocked: true, unlocked: true }); expect(errors).toEqual([]);
});

test('loads only approved production files and maintains one BGM channel', async ({ page }) => {
  const requests: string[] = []; const errors: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/assets/audio/music/')) requests.push(request.url()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await startGame(page); await expectHealthy(page, 'gameplay');
  expect(requests.filter((url) => url.endsWith('.ogg')).map((url) => url.split('/').at(-1)).sort()).toEqual(['1.ogg', '2.ogg', '3.ogg', 'open.ogg']);
  expect(requests.some((url) => url.endsWith('/4.ogg'))).toBe(false);
  expect((await state(page))?.normalGain).toBeCloseTo(.49, 2);
  expect(errors).toEqual([]);
});

test('first valid autoplay unlock starts prioritized menu music and game transition remains correct', async ({ page }) => {
  await rejectFirstAutoplay(page); await page.goto('./');
  await expect.poll(async () => (await lifecycle(page))?.autoplayBlocked).toBe(true);
  await expect.poll(async () => (await state(page))?.loadedTracks.includes('open')).toBe(true);
  expect((await state(page))?.activeChannels ?? 0).toBe(0);
  await page.getByTestId('menu-settings-button').click();
  await expectHealthy(page, 'menu');
  expect(await lifecycle(page)).toMatchObject({ unlocked: true, fullscreen: false, contextState: 'running' });
  expect((await state(page))?.trackId).toBe('open');
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('play-button').click();
  await expectHealthy(page, 'gameplay');
  await page.keyboard.press('KeyA'); await page.locator('body').dispatchEvent('pointerdown');
  expect((await state(page))?.mode).toBe('gameplay');
});

test('START is a complete first interaction and enters gameplay without a prior page click', async ({ page }) => {
  await rejectFirstAutoplay(page); await page.goto('./'); await expect.poll(async () => (await lifecycle(page))?.autoplayBlocked).toBe(true); expect((await state(page))?.activeChannels ?? 0).toBe(0);
  await page.getByTestId('play-button').click(); await expectHealthy(page, 'gameplay');
  const debug = await state(page); expect(debug?.pendingGameplayTransition).toBe(false); expect(debug?.trackId).toMatch(/^(1|2|3)$/); expect((await lifecycle(page))?.unlocked).toBe(true);
});

test('fullscreen rejection cannot prevent first-interaction audio unlock', async ({ page }) => {
  await page.goto('./'); await page.evaluate(() => Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: () => Promise.reject(new Error('rejected')) }));
  await page.getByTestId('play-button').click(); await expectHealthy(page, 'gameplay');
  expect(await lifecycle(page)).toMatchObject({ unlocked: true, fullscreen: false, contextState: 'running' });
});

test('fullscreen success remains independent and creates no duplicate music source', async ({ page }) => {
  await page.goto('./'); await page.evaluate(() => {
    let fullscreenElement: Element | null = null;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement });
    Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: () => { fullscreenElement = document.documentElement; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); } });
  });
  await page.getByTestId('play-button').click(); await expectHealthy(page, 'gameplay');
  expect(await lifecycle(page)).toMatchObject({ unlocked: true, fullscreen: true, contextState: 'running' }); expect((await state(page))?.activeChannels).toBe(1);
});

test('repeated fullscreen changes remain separate from unlocked audio state', async ({ page }) => {
  await startGame(page); await expectHealthy(page, 'gameplay');
  await page.evaluate(() => {
    let fullscreenElement: Element | null = null;
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fullscreenElement });
    for (let index = 0; index < 30; index += 1) { fullscreenElement = index % 2 ? null : document.documentElement; document.dispatchEvent(new Event('fullscreenchange')); }
  });
  expect(await lifecycle(page)).toMatchObject({ unlocked: true, fullscreen: false, contextState: 'running' }); expect((await state(page))?.activeChannels).toBe(1);
});

test('keyboard can perform first unlock, while focus and visibility cannot', async ({ page }) => {
  await rejectFirstAutoplay(page); await page.goto('./'); await expect.poll(async () => (await lifecycle(page))?.autoplayBlocked).toBe(true); await expect.poll(async () => (await state(page))?.loadedTracks.includes('open')).toBe(true);
  await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(100); expect((await state(page))?.activeChannels ?? 0).toBe(0);
  await page.getByTestId('menu-settings-button').focus(); await page.keyboard.press('Space'); await expectHealthy(page, 'menu');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus')); });
  await expectHealthy(page, 'menu');
});

test('START preserves the current menu offset until its loop boundary without overlap', async ({ page }) => {
  await page.goto('./'); await page.getByTestId('menu-settings-button').click(); await expectHealthy(page, 'menu');
  await page.waitForTimeout(350); const before = await state(page);
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('play-button').click();
  await expect.poll(async () => { const music = await state(page); return music?.pendingGameplayTransition || music?.mode === 'gameplay'; }).toBe(true);
  const pending = await state(page);
  if (pending?.pendingGameplayTransition) { expect(pending.mode).toBe('menu'); expect(pending.trackId).toBe('open'); expect(pending.position).toBeGreaterThan(before?.position ?? 0); expect(pending.activeChannels).toBe(1); }
  await page.waitForTimeout(250); const continued = await state(page); expect(continued?.activeChannels).toBe(1);
  if (continued?.pendingGameplayTransition) { expect(continued.trackId).toBe('open'); expect(continued.generation).toBe(pending?.generation); }
  else expect(continued?.trackId).toMatch(/^(1|2|3)$/);
  await expectHealthy(page, 'gameplay'); expect((await state(page))?.pendingGameplayTransition).toBe(false);
});

test('returning to menu cancels a pending gameplay transition', async ({ page }) => {
  await page.goto('./'); await page.getByTestId('menu-settings-button').click(); await expectHealthy(page, 'menu');
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('play-button').click();
  await expect.poll(async () => (await state(page))?.pendingGameplayTransition, { timeout: 15_000 }).toBe(true);
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-menu-main-menu-button').click();
  await expectHealthy(page, 'menu'); const debug = await state(page);
  expect(debug?.pendingGameplayTransition).toBe(false); expect(debug?.trackId).toBe('open'); expect(debug?.activeChannels).toBe(1);
});

for (const result of ['win', 'lose'] as const) {
  test(`pending open.ogg handoff is fully silenced by ${result} result ownership`, async ({ page }) => {
    await page.unroute('**/assets/audio/music/open.ogg');
    await page.route('**/assets/audio/music/open.ogg', (route) => route.fulfill({ status: 200, contentType: 'audio/ogg', body: productionMenuTrack }));
    await page.goto('./'); await page.getByTestId('menu-settings-button').click(); await expectHealthy(page, 'menu');
    await page.getByTestId('settings-back-button').click(); await page.getByTestId('play-button').click();
    await expect.poll(async () => (await state(page))?.pendingGameplayTransition, { timeout: 15_000 }).toBe(true);
    expect((await state(page))?.trackId).toBe('open'); await page.getByTestId(`developer-${result}`).click();
    await expect.poll(async () => (await state(page))?.state).toBe('stopped');
    expect(await state(page)).toMatchObject({ desiredMusicState: 'result', activeChannels: 0, trackId: null, pendingGameplayTransition: false });
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'hidden', { configurable: true, value: false });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(3_500);
    expect(await state(page)).toMatchObject({ desiredMusicState: 'result', activeChannels: 0, trackId: null, pendingGameplayTransition: false });
  });
}

for (const result of ['win', 'lose'] as const) {
  test(`${result} fades out, fully stops, and leaves the result menu silent`, async ({ page }) => {
    await startGame(page); await expectHealthy(page, 'gameplay');
    await expect(page.getByTestId(`developer-${result}`)).toBeEnabled(); await page.getByTestId(`developer-${result}`).click();
    expect((await state(page))?.state).toBe('fading'); expect((await state(page))?.activeChannels).toBe(1);
    await expect.poll(async () => (await state(page))?.state).toBe('stopped');
    const stopped = await state(page); expect(stopped?.desiredMusicState).toBe('result'); expect(stopped?.activeChannels).toBe(0); expect(stopped?.masterGain).toBeCloseTo(0, 2); expect(stopped?.trackId).toBeNull();
    await page.waitForTimeout(250); expect((await state(page))?.activeChannels).toBe(0);
    await page.getByTestId('next-level-button').click(); await expectHealthy(page, 'gameplay');
    expect((await state(page))?.activeChannels).toBe(1);
  });
}

test('returning from a silent result menu restores menu music', async ({ page }) => {
  await startGame(page); await expectHealthy(page, 'gameplay'); await page.getByTestId('developer-lose').click();
  await expect.poll(async () => (await state(page))?.state).toBe('stopped'); await page.getByTestId('menu-return-button').click();
  await expectHealthy(page, 'menu'); expect((await state(page))?.trackId).toBe('open');
});

test('pause/resume 50 times retains the same track and never duplicates', async ({ page }) => {
  await startGame(page); await expectHealthy(page, 'gameplay');
  const initialTrack = (await state(page))?.trackId;
  for (let index = 0; index < 50; index += 1) {
    await page.getByTestId('pause-button').click();
    expect((await state(page))?.activeChannels).toBe(0);
    await page.getByTestId('resume-button').click();
    expect((await state(page))?.trackId).toBe(initialTrack);
    expect((await state(page))?.activeChannels).toBe(1);
  }
  await expectHealthy(page, 'gameplay');
});

test('visibility and focus recovery survive simulated long inactivity', async ({ page }) => {
  await startGame(page); await expectHealthy(page, 'gameplay');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(async () => (await state(page))?.state).toBe('paused');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
  await expect.poll(async () => (await state(page))?.contextState).toBe('running');
  await page.getByTestId('resume-button').click();
  await expectHealthy(page, 'gameplay');
});

test('return to menu and start game 30 times keeps one correct BGM', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page); await expectHealthy(page, 'gameplay');
  for (let index = 0; index < 30; index += 1) {
    await page.getByTestId('pause-button').click(); await page.getByTestId('pause-menu-main-menu-button').click();
    await expectHealthy(page, 'menu');
    await page.getByTestId('play-button').click(); await expectHealthy(page, 'gameplay');
  }
});

test('failure and retry 30 times keeps Result silent and restarts one gameplay BGM', async ({ page }) => {
  test.setTimeout(120_000); await startGame(page); await expectHealthy(page, 'gameplay');
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByTestId('developer-lose')).toBeEnabled(); await page.getByTestId('developer-lose').click(); await expect(page.getByTestId('next-level-button')).toBeVisible();
    await expect.poll(async () => (await state(page))?.state).toBe('stopped');
    expect(await state(page)).toMatchObject({ desiredMusicState: 'result', mode: null, activeChannels: 0 });
    await page.getByTestId('next-level-button').click(); await expectHealthy(page, 'gameplay');
  }
});

test('victory and next stage 30 times keeps Result silent and restarts one gameplay BGM', async ({ page }) => {
  test.setTimeout(120_000); await startGame(page); await expectHealthy(page, 'gameplay');
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByTestId('developer-win')).toBeEnabled(); await page.getByTestId('developer-win').click(); await expect(page.getByTestId('next-level-button')).toBeVisible();
    await expect.poll(async () => (await state(page))?.state).toBe('stopped');
    expect(await state(page)).toMatchObject({ desiredMusicState: 'result', mode: null, activeChannels: 0 });
    await page.getByTestId('next-level-button').click(); await expectHealthy(page, 'gameplay');
  }
});

test('music download failures remain isolated from gameplay and SFX', async ({ page }) => {
  await page.route('**/assets/audio/music/*.ogg', (route) => route.abort()); const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await startGame(page); await expect(page.getByTestId('game-board')).toBeVisible(); await expect.poll(async () => (await state(page))?.state, { timeout: 15_000 }).toBe('unavailable');
  const debug = await state(page); expect(debug?.trackId).toBeNull(); expect(debug?.activeChannels).toBe(0); await page.getByTestId('hint-button').click(); await expect(page.locator('.tile.hinted')).toHaveCount(2); expect(errors).toEqual([]);
});
