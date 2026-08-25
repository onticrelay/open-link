import { expect, test, type Locator } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ viewport: { width: 1280, height: 720 } });

const rect = (locator: Locator) => locator.evaluate((node) => node.getBoundingClientRect().toJSON());

test('captures corrected Failure layout while preserving Victory', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production proof is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await page.getByTestId('developer-win').click();
  const victoryTransforms = await page.evaluate(() => ({
    label: getComputedStyle(document.querySelector('.result-label')!).transform,
    title: getComputedStyle(document.querySelector('.result-title')!).transform,
    score: getComputedStyle(document.querySelector('.result-score')!).transform,
    stars: getComputedStyle(document.querySelector('[data-testid="result-stars"]')!).transform,
    evaluation: getComputedStyle(document.querySelector('[data-testid="result-evaluation"]')!).transform,
    actions: getComputedStyle(document.querySelector('[data-testid="result-dialog-actions"]')!).transform,
  }));
  expect(victoryTransforms).toEqual({ label: 'matrix(1, 0, 0, 1, 0, -8)', title: 'matrix(1, 0, 0, 1, 0, 39)', score: 'matrix(1, 0, 0, 1, 0, 32)', stars: 'matrix(1, 0, 0, 1, 0, 18)', evaluation: 'matrix(1, 0, 0, 1, 0, 5)', actions: 'matrix(1, 0, 0, 1, 0, -68)' });

  await page.getByTestId('next-level-button').click();
  await page.getByTestId('developer-lose').click();
  await page.waitForTimeout(900);
  const panel = await rect(page.locator('.result-dialog'));
  const title = await rect(page.locator('.result-title'));
  const subtitle = await rect(page.locator('.result-subtitle'));
  const score = await rect(page.locator('.result-score'));
  const actions = await rect(page.getByTestId('result-dialog-actions'));
  expect(title.bottom).toBeLessThan(subtitle.top);
  expect(subtitle.bottom).toBeLessThan(score.top);
  expect(score.bottom).toBeLessThan(actions.top);
  expect(Math.abs((actions.left + actions.right) / 2 - (panel.left + panel.right) / 2)).toBeLessThan(1);
  expect(panel.bottom - actions.bottom).toBeGreaterThan(40);
  await expect(page.getByTestId('next-level-button')).toHaveText('重试');
  await expect(page.getByTestId('menu-return-button')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('after-failure.png') });
});
