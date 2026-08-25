import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ video: 'on', viewport: { width: 1280, height: 720 } });

test('records one-star, two-star, three-star, and failure production results', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production preview is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('developer-win')).toBeEnabled();
  await page.addStyleTag({ content: '.result-stars{visibility:hidden}' });
  await page.getByTestId('developer-win').click();
  await expect(page.locator('.result-star')).toHaveCount(3);
  const stars = await page.locator('.result-star').evaluateAll((nodes) => nodes.map((node) => node.outerHTML));

  for (const count of [1, 2, 3]) {
    await page.getByTestId('result-stars').evaluate((root, payload) => {
      root.innerHTML = payload.stars.slice(0, payload.count).join('');
      root.style.visibility = 'visible';
      root.setAttribute('aria-label', `获得 ${payload.count} 颗星`);
    }, { stars, count });
    await expect(page.locator('.result-star')).toHaveCount(count);
    await page.waitForTimeout(1_900);
    if (count === 3) await page.screenshot({ path: testInfo.outputPath('after-victory-three-stars.png') });
  }

  await page.getByTestId('next-level-button').click();
  await expect(page.getByTestId('developer-lose')).toBeEnabled();
  await page.getByTestId('developer-lose').click();
  await expect(page.locator('#app')).toHaveClass(/status-lost/);
  await page.waitForTimeout(1_200);
  await page.screenshot({ path: testInfo.outputPath('after-failure.png') });
  await page.waitForTimeout(900);
});
