import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test('Forest World mounts one visible, base-aware background below gameplay chrome', async ({ page }, testInfo) => {
  await disableImmersiveApis(page);
  await page.addInitScript(() => {
    Math.random = () => 0.4; // Forest is index 3 in the World registry.
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
  });
  const requestedAssets: string[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/assets/worlds/forest/scenes/forest-world-master.png')) requestedAssets.push(response.url());
  });

  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('game-hud').locator('.ui-theme-badge')).toHaveCount(0);
  await expect(page.locator('.tile')).toHaveCount(96);

  const background = page.locator('.world-background');
  await expect(background).toBeVisible();
  const state = await background.evaluate((element) => {
    const root = element.parentElement!;
    const physicalLayer = root.parentElement!;
    const scaleWrapper = document.querySelector<HTMLElement>('[data-testid="game-scale-wrapper"]')!;
    const image = element.querySelector<HTMLElement>('.world-background__image--base')!;
    const distant = element.querySelector<HTMLElement>('.world-background__image--distant')!;
    const middle = element.querySelector<HTMLElement>('.world-background__image--middle')!;
    const boardLayer = element.querySelector<HTMLElement>('.world-background__image--board')!;
    const style = getComputedStyle(element);
    return {
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      source: style.getPropertyValue('--world-background-image'),
      cover: getComputedStyle(image).backgroundSize,
      position: getComputedStyle(image).backgroundPosition,
      backgroundZ: getComputedStyle(physicalLayer).zIndex,
      presentationZ: getComputedStyle(scaleWrapper).zIndex,
      distantFilter: getComputedStyle(distant).filter,
      middleFilter: getComputedStyle(middle).filter,
      boardFilter: getComputedStyle(boardLayer).filter,
      masks: [distant, middle, boardLayer].every((layer) => getComputedStyle(layer).getPropertyValue('mask-image') !== 'none' || getComputedStyle(layer).getPropertyValue('-webkit-mask-image') !== 'none'),
    };
  });

  expect(state.width).toBeGreaterThan(0); expect(state.height).toBeGreaterThan(0);
  expect(state.source).toContain('/games/open-link/assets/worlds/forest/scenes/forest-world-master.png');
  expect(state.cover).toBe('cover'); expect(state.position).toBe('50% 50%');
  expect(Number(state.backgroundZ)).toBeLessThan(Number(state.presentationZ));
  expect(state.distantFilter).toContain('3.5px'); expect(state.middleFilter).toContain('2px'); expect(state.boardFilter).toContain('0.75px'); expect(state.masks).toBe(true);
  await expect.poll(() => requestedAssets.some((url) => url.endsWith('/games/open-link/assets/worlds/forest/scenes/forest-world-master.png'))).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('forest-background-runtime.png') });

  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-menu-main-menu-button').click();
  await page.getByTestId('play-button').click();
  expect(await page.locator('.world-background').count()).toBe(1);
});

test('Start Screen uses one cinematic video and resumes it after gameplay', async ({ page }) => {
  await disableImmersiveApis(page);
  await page.goto('./');

  const video = page.locator('.ui-start-menu__ambient-video');
  await expect(video).toHaveCount(1);
  await expect(page.locator('.ambient-effects')).toHaveCount(0);
  await expect(page.locator('.ui-start-menu__background-fallback')).toBeVisible();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => ({ paused: element.paused, time: element.currentTime, readyState: element.readyState })))
    .toMatchObject({ paused: false, readyState: 4 });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.1);

  const presentation = await video.evaluate((element: HTMLVideoElement) => ({
    autoplay: element.autoplay,
    muted: element.muted,
    loop: element.loop,
    playsInline: element.playsInline,
    preload: element.preload,
    poster: element.poster,
    fit: getComputedStyle(element).objectFit,
    position: getComputedStyle(element).objectPosition,
    pointerEvents: getComputedStyle(element).pointerEvents,
  }));
  expect(presentation).toMatchObject({ autoplay: true, muted: true, loop: true, playsInline: true, preload: 'auto', fit: 'cover', position: '50% 50%', pointerEvents: 'none' });
  expect(presentation.poster).toContain('/games/open-link/assets/ui/background/bg.png');

  await video.evaluate((element: HTMLVideoElement) => { element.currentTime = 24.8; });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime), { timeout: 2_000 }).toBeLessThan(1.5);
  expect(await video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(false);

  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('game-screen')).toBeVisible();
  const pausedTime = await video.evaluate((element: HTMLVideoElement) => ({ paused: element.paused, time: element.currentTime }));
  expect(pausedTime.paused).toBe(true);

  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-menu-main-menu-button').click();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(false);
  const resumedTime = await video.evaluate((element: HTMLVideoElement) => element.currentTime);
  expect(resumedTime).toBeGreaterThanOrEqual(pausedTime.time - 0.05);
});

test('Start Screen displays only the poster fallback for reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');

  const video = page.locator('.ui-start-menu__ambient-video');
  await expect(video).toBeHidden();
  await expect(page.locator('.ui-start-menu__background-fallback')).toBeVisible();
  expect(await video.evaluate((element: HTMLVideoElement) => element.paused)).toBe(true);
  await expect(page.locator('.ambient-effects')).toHaveCount(0);
});
