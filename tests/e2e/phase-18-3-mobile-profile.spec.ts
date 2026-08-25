import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const targets = [
  { name: 'iphone-844x390', width: 844, height: 390, profile: 'mobile', tiles: 64, minimumTile: 55 },
  { name: 'iphone-932x430', width: 932, height: 430, profile: 'mobile', tiles: 68, minimumTile: 55 },
  { name: 'android-915x412', width: 915, height: 412, profile: 'mobile', tiles: 68, minimumTile: 55 },
  { name: 'ipad-1024x768', width: 1024, height: 768, profile: 'tablet', tiles: 48, minimumTile: 48 },
] as const;

test.beforeEach(async ({ page }) => {
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
});

async function assertInsideViewport(page: Page, selector: string): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  expect(box).not.toBeNull();
  const viewport = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.y).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
}

for (const target of targets) {
  test(`touch profile is usable at ${target.name}`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Touch profiles require a touch-first browser context');
    await page.setViewportSize(target);
    await page.goto('./');
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', target.profile);
    for (const id of ['play-button', 'continue-button', 'menu-settings-button', 'exit-button']) {
      const button = page.getByTestId(id);
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(55);
      await assertInsideViewport(page, `[data-testid="${id}"]`);
    }
    await page.screenshot({ path: testInfo.outputPath(`${target.name}-start.png`) });

    await page.getByTestId('play-button').click();
    await expect(page.locator('.tile')).toHaveCount(target.tiles);
    const tile = await page.locator('.tile').first().boundingBox();
    expect(tile!.width).toBeGreaterThanOrEqual(target.minimumTile);
    expect(Math.abs(tile!.width - tile!.height)).toBeLessThanOrEqual(1);
    await assertInsideViewport(page, '[data-testid="game-board"]');
    await page.screenshot({ path: testInfo.outputPath(`${target.name}-game.png`) });

    await page.getByTestId('hint-button').click();
    const hinted = page.locator('.tile.hinted');
    await expect(hinted).toHaveCount(2);
    const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
    for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).tap();
    await expect(page.locator('.tile.removed')).toHaveCount(2);

    await page.getByTestId('pause-button').tap();
    for (const id of ['resume-button', 'pause-settings-button', 'pause-menu-main-menu-button']) expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(55);
    await page.getByTestId('pause-settings-button').tap();
    await expect(page.getByTestId('settings-panel')).toBeVisible();
    await assertInsideViewport(page, '[data-testid="settings-panel"]');
    for (const id of ['settings-default-button', 'settings-back-button']) expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(55);
    await page.screenshot({ path: testInfo.outputPath(`${target.name}-settings.png`) });

    await page.getByTestId('settings-back-button').tap(); await page.getByTestId('resume-button').tap();
    if (await page.getByTestId('developer-toggle').isVisible()) {
      await page.getByTestId('developer-toggle').click();
    }
    await page.getByTestId('developer-win').click();
    await expect(page.locator('#app')).toHaveClass(/status-won/);
    await assertInsideViewport(page, '.result-dialog');
    const actions = await page.getByTestId('result-dialog-actions').boundingBox();
    const title = await page.locator('.result-title').boundingBox();
    const stars = await page.getByTestId('result-stars').boundingBox();
    expect(actions!.y).toBeGreaterThan(title!.y + title!.height);
    expect(actions!.y).toBeGreaterThan(stars!.y + stars!.height - 1);
    expect((await page.getByTestId('next-level-button').boundingBox())!.height).toBeGreaterThanOrEqual(55);
    await page.screenshot({ path: testInfo.outputPath(`${target.name}-victory.png`) });
  });
}

test('desktop retains the high-density board and existing control geometry', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Desktop regression runs in a desktop pointer context');
  await page.setViewportSize({ width: 1920, height: 1080 }); await page.goto('./');
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'desktop');
  expect((await page.getByTestId('play-button').boundingBox())!.height).toBeCloseTo(84, 0);
  await page.getByTestId('play-button').click(); await expect(page.locator('.tile')).toHaveCount(96);
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '9');
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '12');
});
