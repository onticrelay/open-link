import { expect, test, type Locator } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ viewport: { width: 1280, height: 720 } });

const rect = (locator: Locator) => locator.evaluate((node) => node.getBoundingClientRect().toJSON());

test('captures corrected Victory hierarchy and foreground evaluation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production proof is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await page.getByTestId('developer-win').click();
  await expect(page.getByTestId('result-evaluation')).toHaveText('Perfect!');
  await page.waitForTimeout(1_500);

  const title = await rect(page.locator('.result-title'));
  const score = await rect(page.locator('.result-score'));
  const stars = await rect(page.getByTestId('result-stars'));
  const evaluation = await rect(page.getByTestId('result-evaluation'));
  const actions = await rect(page.getByTestId('result-dialog-actions'));
  const visibleStarBottom = await page.locator('.result-star__image').first().evaluate(async (node) => {
    const image = node as HTMLImageElement;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let bottom = 0;
    for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) {
      if (pixels[(y * canvas.width + x) * 4 + 3]! > 8) bottom = y + 1;
    }
    const bounds = image.getBoundingClientRect();
    return bounds.top + bottom / canvas.height * bounds.height;
  });
  expect(title.bottom).toBeLessThan(score.top);
  expect(score.bottom).toBeLessThan(stars.top);
  expect(visibleStarBottom).toBeLessThan(evaluation.top);
  expect(evaluation.bottom).toBeLessThan(actions.top);
  const layers = await page.evaluate(() => ({
    evaluation: Number.parseInt(getComputedStyle(document.querySelector('[data-testid="result-evaluation"]')!).zIndex, 10),
    actions: Number.parseInt(getComputedStyle(document.querySelector('[data-testid="result-dialog-actions"]')!).zIndex, 10),
  }));
  expect(layers.evaluation).toBeGreaterThan(layers.actions);
  await page.screenshot({ path: testInfo.outputPath('after-victory.png') });
});
