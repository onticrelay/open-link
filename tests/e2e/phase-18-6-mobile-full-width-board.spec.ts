import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const phones = [
  { name: 'iphone-844x390', width: 844, height: 390, columns: 14, tiles: 64 },
  { name: 'android-915x412', width: 915, height: 412, columns: 15, tiles: 68 },
  { name: 'iphone-932x430', width: 932, height: 430, columns: 15, tiles: 68 },
] as const;
const stageTen = { schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

for (const phone of phones) test(`phone board region fills safe width at ${phone.name}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires touch-first browser context');
  await page.setViewportSize(phone); await page.goto('./');
  await page.evaluate((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), stageTen);
  await page.reload(); await page.getByTestId('play-button').tap(); await expect(page.locator('.tile').first()).toBeVisible();
  await expect(page.locator('.tile')).toHaveCount(phone.tiles);
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(phone.columns));
  const geometry = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
    return { viewportWidth: visualViewport?.width ?? innerWidth, stage: rect('.game-stage'), shell: rect('[data-testid="board-shell"]'), board: rect('[data-testid="game-board"]'), tile: rect('.tile') };
  });
  const widthRatio = geometry.board.width / geometry.viewportWidth;
  expect(geometry.shell.width / geometry.stage.width).toBeGreaterThan(.995);
  expect(widthRatio).toBeGreaterThanOrEqual(.965); expect(widthRatio).toBeLessThanOrEqual(.985);
  expect(geometry.tile.width).toBeGreaterThanOrEqual(55);
  expect(geometry.board.x).toBeLessThanOrEqual(phone.width * .018);
  expect(phone.width - geometry.board.right).toBeLessThanOrEqual(phone.width * .018);
  await testInfo.attach('full-width-geometry.json', { body: JSON.stringify({ ...geometry, widthRatio }, null, 2), contentType: 'application/json' });
  await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game.png`) });
});

for (const locked of [
  { name: 'tablet', width: 1024, height: 768, profile: 'tablet', rows: 6, columns: 8, tiles: 48 },
  { name: 'desktop', width: 1920, height: 1080, profile: 'desktop', rows: 8, columns: 12, tiles: 96 },
] as const) test(`${locked.name} board profile remains locked`, async ({ page }, testInfo) => {
  const mobileProject = testInfo.project.name.includes('mobile');
  test.skip(locked.profile === 'tablet' ? !mobileProject : mobileProject, 'Use matching pointer profile');
  await page.setViewportSize(locked); await page.goto('./');
  await page.evaluate((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), stageTen);
  await page.reload(); await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', locked.profile);
  await expect(page.locator('.tile')).toHaveCount(locked.tiles);
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(locked.rows));
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(locked.columns));
});
