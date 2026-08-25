import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const stageSixProgress = { schemaVersion: 2, currentStage: 6, highestStageReached: 6, totalStagesCompleted: 5, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Lifecycle scenarios run in Chromium and WebKit desktop projects');
  await disableImmersiveApis(page);
  await page.addInitScript((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), stageSixProgress);
});

async function expectStageSixPlaying(page: import('@playwright/test').Page): Promise<void> {
  await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await expect(page.getByTestId('start-screen')).toBeHidden();
  await expect(page.getByTestId('game-hud')).toBeVisible();
  await expect(page.getByTestId('game-board')).toBeVisible();
  await expect(page.getByTestId('stage-number')).toHaveText('第 6 局');
  await expect(page.locator('.tile')).toHaveCount(64);
}

test('returning to menu and continuing creates a fresh Stage 6 session from cached tiles', async ({ page }) => {
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expectStageSixPlaying(page);
  await page.getByTestId('pause-button').click();
  await page.getByTestId('menu-return-button').click();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (globalThis as typeof globalThis & { __OPEN_LINK_MUSIC__?: { state: string; activeChannels: number } }).__OPEN_LINK_MUSIC__?.state)).toBe('stopped');

  await page.getByTestId('play-button').click();
  await expectStageSixPlaying(page);
  const initialTimer = await page.getByTestId('timer').textContent();
  await page.waitForTimeout(1_100);
  expect(await page.getByTestId('timer').textContent()).not.toBe(initialTimer);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.getByTestId('pause-button').click();
    await page.getByTestId('menu-return-button').click();
    await page.getByTestId('play-button').click();
    await expectStageSixPlaying(page);
    expect(await page.locator('[data-testid="game-hud"]')).toHaveCount(1);
    expect(await page.locator('[data-testid="game-board"]')).toHaveCount(1);
  }
  const music = await page.evaluate(() => (globalThis as typeof globalThis & { __OPEN_LINK_MUSIC__?: { activeChannels: number } }).__OPEN_LINK_MUSIC__);
  expect(music?.activeChannels ?? 0).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('open-link.progress')!).currentStage)).toBe(6);
});

test('failed tile images show fallbacks, return safely to menu, and recover on the next stage', async ({ page }) => {
  await page.route(/\/assets\/tiles\/.*\.png$/, (route) => route.abort());
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('loading-overlay')).toBeVisible();
  await expect(page.getByTestId('loading-progress')).toHaveText('100%');
  await expectStageSixPlaying(page);
  await expect(page.locator('.tile img')).toHaveCount(0);
  await expect(page.locator('.tile .missing-tile')).toHaveCount(64);
  await page.getByTestId('pause-button').click();
  await page.getByTestId('menu-return-button').click();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect(page.locator('#app')).toHaveClass(/status-menu/);
  await page.unroute(/\/assets\/tiles\/.*\.png$/);
  await page.getByTestId('play-button').click();
  await expectStageSixPlaying(page);
  await expect(page.locator('.tile img')).toHaveCount(64);
  await expect(page.locator('.tile .missing-tile')).toHaveCount(0);
});
