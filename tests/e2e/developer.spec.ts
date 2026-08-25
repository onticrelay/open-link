import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const saved = { schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test.beforeEach(async ({ page }) => {
  await disableImmersiveApis(page);
  await page.addInitScript((progress) => { if (!localStorage.getItem('open-link.progress')) localStorage.setItem('open-link.progress', JSON.stringify(progress)); }, saved);
  await page.goto('./');
});

test('developer Win and Lose reuse the formal settlement lifecycle', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Desktop panel layout');
  await expect(page.getByTestId('developer-panel')).toBeVisible();
  await expect(page.getByTestId('developer-stage')).toHaveText('Stage 7');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('developer-win')).toBeEnabled();
  await page.getByTestId('developer-win').click();
  await expect(page.locator('#app')).toHaveClass(/status-won/);
  await expect(page.getByTestId('result-stars')).toHaveAttribute('aria-label', '获得 3 颗星');
  await expect(page.locator('.result-dialog__panel')).toHaveAttribute('src', /\/assets\/v-[^/]+\.png$/);
  await expect(page.locator('.result-star')).toHaveCount(3);
  await expect(page.locator('.result-star__image').first()).toHaveAttribute('src', /\/assets\/star-v1-[^/]+\.png$/);
  await expect(page.locator('.result-star__sparkle')).toHaveCount(24);
  expect(await page.locator('.result-star').evaluateAll((stars) => stars.map((star) => getComputedStyle(star).getPropertyValue('--star-delay').trim()))).toEqual(['0ms', '250ms', '500ms']);
  await page.waitForTimeout(1_200);
  await expect(page.locator('.result-star__image').last()).toHaveCSS('opacity', '1');
  await expect(page.locator('.result-star__glow').last()).toHaveCSS('opacity', '0');
  await expect(page.locator('.result-star__sparkle').last()).toHaveCSS('opacity', '0');
  let progress = await page.evaluate(() => JSON.parse(localStorage.getItem('open-link.progress')!));
  expect(progress).toMatchObject({ currentStage: 8, totalStagesCompleted: 7, hintInventory: 11, shuffleInventory: 11 });
  await page.getByTestId('next-level-button').click();
  await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await expect(page.getByTestId('developer-stage')).toHaveText('Stage 8');
  await page.getByTestId('developer-lose').click();
  await expect(page.locator('#app')).toHaveClass(/status-lost/);
  await expect(page.locator('.result-dialog__panel')).toHaveAttribute('src', /\/assets\/loss-[^/]+\.png$/);
  await expect(page.locator('.result-star')).toHaveCount(0);
  await expect(page.getByTestId('next-level-button')).toHaveText('重试');
  await expect(page.getByTestId('menu-return-button')).toBeVisible();
  progress = await page.evaluate(() => JSON.parse(localStorage.getItem('open-link.progress')!));
  expect(progress).toMatchObject({ currentStage: 8, totalStagesCompleted: 7, hintInventory: 11, shuffleInventory: 11 });
  await page.getByTestId('next-level-button').click();
  await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await page.getByTestId('developer-jump').click();
  await page.getByTestId('developer-jump-input').fill('100');
  await expect(page.getByTestId('developer-jump-input')).toHaveValue('100');
  await page.getByTestId('developer-jump-confirm').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('open-link.progress')!).currentStage)).toBe(100);
  await expect(page.getByTestId('developer-stage')).toHaveText('Stage 100');
  await page.evaluate(() => { window.confirm = () => true; });
  await page.getByTestId('developer-reset').click();
  await expect(page.getByTestId('developer-stage')).toHaveText('Stage 1');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('open-link.progress')!).hintInventory)).toBe(10);
});

test('mobile developer panel stays collapsed until explicitly opened', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Mobile panel layout');
  await expect(page.getByTestId('developer-panel')).toBeVisible();
  await expect(page.getByTestId('developer-toggle')).toBeVisible();
  await expect(page.getByTestId('developer-stage')).toBeHidden();
  await page.getByTestId('developer-toggle').click();
  await expect(page.getByTestId('developer-stage')).toHaveText('Stage 7');
  await expect(page.getByTestId('developer-win')).toBeVisible();
  await expect(page.getByTestId('developer-lose')).toBeVisible();
});
