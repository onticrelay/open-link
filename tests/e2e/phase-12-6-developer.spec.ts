import { expect, test, type Locator } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ video: 'on', viewport: { width: 1280, height: 720 } });

const rect = (locator: Locator) => locator.evaluate((node) => node.getBoundingClientRect().toJSON());

test('captures final Victory evaluation and Failure balance', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production preview is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await page.getByTestId('developer-win').click();
  await expect(page.getByTestId('result-evaluation')).toHaveText('Perfect!');
  await page.waitForTimeout(1_500);

  const victory = {
    title: await rect(page.locator('.result-title')),
    score: await rect(page.locator('.result-score')),
    stars: await rect(page.getByTestId('result-stars')),
    evaluation: await rect(page.getByTestId('result-evaluation')),
    actions: await rect(page.getByTestId('result-dialog-actions')),
  };
  expect(victory.title.bottom).toBeLessThan(victory.score.top);
  expect(victory.score.bottom).toBeLessThan(victory.stars.top);
  expect(victory.stars.bottom).toBeLessThan(victory.evaluation.top);
  expect(victory.evaluation.bottom).toBeLessThanOrEqual(victory.actions.top);
  await page.screenshot({ path: testInfo.outputPath('after-victory.png') });
  await page.waitForTimeout(600);

  await page.getByTestId('next-level-button').click();
  await page.getByTestId('developer-lose').click();
  await expect(page.getByTestId('result-evaluation')).toHaveText('');
  await page.waitForTimeout(900);
  const failure = {
    title: await rect(page.locator('.result-title')),
    subtitle: await rect(page.locator('.result-subtitle')),
    score: await rect(page.locator('.result-score')),
    actions: await rect(page.getByTestId('result-dialog-actions')),
  };
  expect(failure.title.bottom).toBeLessThan(failure.subtitle.top);
  expect(failure.subtitle.bottom).toBeLessThan(failure.score.top);
  expect(failure.score.bottom).toBeLessThan(failure.actions.top);
  await page.screenshot({ path: testInfo.outputPath('after-failure.png') });
  await page.waitForTimeout(800);
});
