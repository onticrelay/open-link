import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const progressFor = (stage: number) => ({ schemaVersion: 2, currentStage: stage, highestStageReached: stage, totalStagesCompleted: Math.max(0, stage - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null });

test.beforeEach(async ({ page }) => { await disableImmersiveApis(page); await page.goto('./'); });

test('every Layout Library silhouette starts successfully', async ({ page }) => {
  const seen = new Set<string>();
  // Stages 3–28 contain all 23 common layouts and both rare layouts once.
  for (let stage = 3; stage <= 28; stage += 1) {
    await page.evaluate((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), progressFor(stage));
    await page.reload();
    await page.getByTestId('play-button').click();
    await expect(page.locator('.tile')).not.toHaveCount(0);
    const debug = await page.getByTestId('developer-board').textContent();
    const layout = debug?.match(/Layout: ([^\n]+)/)?.[1];
    expect(layout).toBeTruthy();
    seen.add(layout!);
  }
  expect(seen.size).toBe(25);
});
