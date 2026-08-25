import { expect, test } from '@playwright/test';
import { BUILD_IDENTIFIER, CACHE_VERIFICATION_TOKEN } from '../../src/config/build-identity';
import { disableImmersiveApis } from './helpers';

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

test('mobile developer overlay identifies the actual running build and cache state', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires mobile profile');
  await page.setViewportSize({ width: 915, height: 412 });
  await page.goto(`./?build=${CACHE_VERIFICATION_TOKEN}`);
  await page.evaluate(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
  await page.reload();
  await page.getByTestId('play-button').click(); await expect(page.locator('.tile img').first()).toBeVisible();
  await page.getByTestId('developer-toggle').click();
  const diagnostics = page.getByTestId('developer-board');
  await expect(diagnostics).toContainText('Open-Link Phase 19');
  await expect(diagnostics).toContainText(`Build: ${BUILD_IDENTIFIER}`);
  await expect(diagnostics).toContainText(`Cache token: MATCH (${CACHE_VERIFICATION_TOKEN})`);
  await expect(diagnostics).toContainText('Profile: mobile-wide');
  await expect(diagnostics).toContainText(/Grid: 5×13/);
  await expect(diagnostics).toContainText(/Tiles: 60/);
  await expect(diagnostics).toContainText(/Layout: sparse-random-holes/);
  await expect(diagnostics).toContainText(/Visible tile coverage: \d{2}\.\d%/);
  await expect(diagnostics).toContainText(/Entry assets: (index-[^\s]+\.js|main\.ts)/);
  await page.screenshot({ path: testInfo.outputPath('android-915x412-build-verification.png') });
});

test('cache verification token reports stale or missing URLs', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires mobile profile');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('./?build=older-build'); await page.getByTestId('developer-toggle').click();
  await expect(page.getByTestId('developer-board')).toContainText('Cache token: MISMATCH');
  await page.goto('./'); await page.getByTestId('developer-toggle').click();
  await expect(page.getByTestId('developer-board')).toContainText('Cache token: MISSING');
});
