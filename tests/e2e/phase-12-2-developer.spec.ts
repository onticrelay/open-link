import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ video: 'on', viewport: { width: 1280, height: 720 } });

test('captures polished Victory and complete Failure artwork', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production preview is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('developer-win')).toBeEnabled();
  await page.getByTestId('developer-win').click();
  await expect(page.locator('#app')).toHaveClass(/status-won/);
  await expect(page.locator('.result-subtitle')).toBeHidden();
  await expect(page.locator('.result-star')).toHaveCount(3);
  await page.waitForTimeout(1_500);
  await page.screenshot({ path: testInfo.outputPath('after-victory.png') });
  await page.waitForTimeout(700);

  await page.getByTestId('next-level-button').click();
  await expect(page.getByTestId('developer-lose')).toBeEnabled();
  await page.getByTestId('developer-lose').click();
  await expect(page.locator('#app')).toHaveClass(/status-lost/);
  const panel = page.locator('.result-dialog__panel');
  await expect(panel).toHaveCSS('object-fit', 'contain');
  await expect(panel).toHaveCSS('clip-path', 'none');
  const dimensions = await panel.evaluate((node) => ({ width: Number.parseFloat(getComputedStyle(node).width), height: Number.parseFloat(getComputedStyle(node).height), naturalWidth: (node as HTMLImageElement).naturalWidth, naturalHeight: (node as HTMLImageElement).naturalHeight }));
  expect(dimensions.width / dimensions.height).toBeCloseTo(1.5, 4);
  expect(dimensions.naturalWidth / dimensions.naturalHeight).toBeCloseTo(1.5, 4);
  await page.waitForTimeout(800);
  await page.screenshot({ path: testInfo.outputPath('after-failure.png') });
  await page.waitForTimeout(900);
});
