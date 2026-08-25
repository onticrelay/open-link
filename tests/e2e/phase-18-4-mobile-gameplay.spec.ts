import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const phones = [
  { name: 'iphone-844x390', width: 844, height: 390, tiles: 60, rows: 5, columns: 13, density: 'expanded' },
  { name: 'iphone-932x430', width: 932, height: 430, tiles: 60, rows: 5, columns: 13, density: 'expanded' },
  { name: 'android-915x412', width: 915, height: 412, tiles: 60, rows: 5, columns: 13, density: 'expanded' },
] as const;

const progress = { schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test.beforeEach(async ({ page }) => {
  await disableImmersiveApis(page);
  await page.addInitScript((saved) => localStorage.setItem('open-link.progress', JSON.stringify(saved)), progress);
});

async function insideViewport(page: Page, selector: string): Promise<void> {
  const box = await page.locator(selector).boundingBox(); const viewport = page.viewportSize()!;
  const roundingTolerance = 5;
  expect(box).not.toBeNull(); expect(box!.x).toBeGreaterThanOrEqual(-roundingTolerance); expect(box!.y).toBeGreaterThanOrEqual(-roundingTolerance);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + roundingTolerance); expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + roundingTolerance);
}

for (const phone of phones) {
  test(`mobile gameplay focus mode at ${phone.name}`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Requires touch-first browser context');
    await page.setViewportSize(phone); await page.goto('./');
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'mobile');
    await expect(page.getByTestId('play-button')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-start.png`) });
    await page.getByTestId('play-button').tap();

    await expect(page.locator('.tile')).toHaveCount(phone.tiles);
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(phone.rows));
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(phone.columns));
    await expect(page.getByTestId('developer-board')).toContainText('Profile: mobile-wide');
    await expect(page.locator('.ui-hud__brand')).toBeHidden();
    await expect(page.locator('.ui-hud__score')).toBeHidden(); await expect(page.locator('.ui-hud__best')).toBeHidden();
    await expect(page.locator('.ui-hud__world-stage')).toBeVisible(); await expect(page.locator('.ui-hud__progress-time')).toBeVisible();

    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      return { board: rect('[data-testid="game-board"]'), tile: rect('.tile'), hud: rect('.ui-hud'), toolbar: rect('.ui-toolbar'), buttons: [...document.querySelectorAll<HTMLElement>('.ui-toolbar button')].map((button) => button.getBoundingClientRect().toJSON()) };
    });
    expect(geometry.tile.width).toBeGreaterThanOrEqual(55); expect(Math.abs(geometry.tile.width - geometry.tile.height)).toBeLessThanOrEqual(1);
    expect(geometry.board.width).toBeGreaterThan(phone.width * .62); expect(geometry.hud.height).toBeLessThanOrEqual(34);
    expect(geometry.buttons).toHaveLength(3); expect(geometry.buttons.every((button) => button.height >= 44)).toBe(true);
    await insideViewport(page, '[data-testid="game-board"]'); await insideViewport(page, '.ui-toolbar');
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game.png`) });

    await page.getByTestId('hint-button').tap(); const hinted = page.locator('.tile.hinted'); await expect(hinted).toHaveCount(2);
    const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
    for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).tap();
    await expect(page.locator('.tile.removed')).toHaveCount(2);

    await page.getByTestId('pause-button').tap(); await expect(page.getByTestId('pause-panel')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-pause.png`) });
    await page.getByTestId('pause-settings-button').tap(); await expect(page.getByTestId('settings-panel')).toBeVisible(); await insideViewport(page, '[data-testid="settings-panel"]');
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-settings.png`) });
    await page.getByTestId('settings-back-button').tap(); await page.getByTestId('resume-button').tap();

    await page.getByTestId('developer-toggle').click();
    await page.getByTestId('developer-win').click(); await expect(page.locator('#app')).toHaveClass(/status-won/); await page.waitForTimeout(700); await insideViewport(page, '.result-dialog');
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-victory.png`) });
    await page.getByTestId('next-level-button').tap(); await expect(page.locator('.tile')).toHaveCount(phone.tiles);
    await page.getByTestId('developer-lose').click(); await expect(page.locator('#app')).toHaveClass(/status-lost/); await insideViewport(page, '.result-dialog');
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-failure.png`) });
  });
}

for (const regression of [
  { name: 'desktop-1920x1080', width: 1920, height: 1080, profile: 'desktop', tiles: 96, rows: 8, columns: 12 },
  { name: 'desktop-1440x900', width: 1440, height: 900, profile: 'desktop', tiles: 96, rows: 8, columns: 12 },
  { name: 'tablet-1024x768', width: 1024, height: 768, profile: 'tablet', tiles: 48, rows: 6, columns: 8 },
] as const) {
  test(`${regression.name} presentation remains unchanged`, async ({ page }, testInfo) => {
    const touchProject = testInfo.project.name.includes('mobile');
    test.skip(regression.profile === 'tablet' ? !touchProject : touchProject, 'Run in the matching pointer context');
    await page.setViewportSize(regression); await page.goto('./'); await page.getByTestId('play-button').click();
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', regression.profile);
    await expect(page.locator('.tile')).toHaveCount(regression.tiles);
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(regression.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(regression.columns));
    await expect(page.locator('.ui-hud__brand')).toBeVisible(); await expect(page.locator('.ui-hud__score')).toBeVisible(); await expect(page.locator('.ui-hud__best')).toBeVisible();
    await expect(page.locator('.ui-toolbar button')).toHaveCount(3);
    await page.screenshot({ path: testInfo.outputPath(`${regression.name}-game.png`) });
  });
}
