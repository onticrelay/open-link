import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const viewports = [
  { name: 'android-915x412', width: 915, height: 412 },
  { name: 'iphone-844x390', width: 844, height: 390 },
  { name: 'ipad-1024x768', width: 1024, height: 768 },
] as const;

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

for (const viewport of viewports) {
  test(`Phase 18 mobile landscape: ${viewport.name}`, async ({ page }, testInfo) => {
    await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.getByTestId('start-screen')).toBeVisible();
    for (const testId of ['play-button', 'continue-button']) {
      const rect = await page.getByTestId(testId).boundingBox();
      expect(rect).not.toBeNull(); expect(rect!.x).toBeGreaterThanOrEqual(0); expect(rect!.y).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(viewport.width); expect(rect!.y + rect!.height).toBeLessThanOrEqual(viewport.height);
    }
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-start.png`) });

    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('virtual-game-stage')).toBeVisible();
    await expect(page.getByTestId('game-board')).toBeVisible();
    const expectedTiles = viewport.name === 'iphone-844x390' ? 64 : viewport.name === 'android-915x412' ? 68 : 48;
    await expect(page.locator('.tile')).toHaveCount(expectedTiles);
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      return {
        viewport: { width: visualViewport?.width ?? document.documentElement.clientWidth, height: visualViewport?.height ?? document.documentElement.clientHeight },
        virtualStage: rect('[data-testid="virtual-game-stage"]'), presentation: rect('[data-testid="game-presentation"]'), board: rect('[data-testid="game-board"]'),
        hud: rect('[data-testid="game-hud"]'), toolbar: rect('[data-testid="toolbar-root"]'), tile: rect('.tile'),
        scale: getComputedStyle(document.querySelector<HTMLElement>('.app-shell')!).getPropertyValue('--virtual-stage-scale'),
      };
    });
    expect(geometry.board.width).toBeGreaterThan(100); expect(geometry.board.height).toBeGreaterThan(100);
    expect(geometry.tile.width).toBeGreaterThanOrEqual(48); expect(Math.abs(geometry.tile.width - geometry.tile.height)).toBeLessThanOrEqual(1);
    const aspect = geometry.viewport.width / geometry.viewport.height;
    if (aspect >= 16 / 9) { expect(geometry.virtualStage.width).toBeCloseTo(geometry.viewport.width, 0); expect(geometry.virtualStage.height).toBeCloseTo(geometry.viewport.height, 0); }
    else expect(geometry.virtualStage.width / geometry.virtualStage.height).toBeCloseTo(16 / 9, 2);
    expect(geometry.board.left).toBeGreaterThanOrEqual(-0.5); expect(geometry.board.right).toBeLessThanOrEqual(geometry.viewport.width + 0.5);
    expect(geometry.board.top).toBeGreaterThanOrEqual(-0.5); expect(geometry.board.bottom).toBeLessThanOrEqual(geometry.viewport.height + 0.5);
    expect(Number(geometry.scale)).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-game.png`) });

    await page.getByTestId('pause-button').click(); await expect(page.getByTestId('pause-panel')).toBeVisible();
    await page.waitForTimeout(260);
    const pauseRect = await page.getByTestId('pause-panel').boundingBox();
    const panelLogicalWidth = viewport.name === 'ipad-1024x768' ? 900 : 1050;
    expect(pauseRect).not.toBeNull(); expect(pauseRect!.width / geometry.virtualStage.height).toBeCloseTo(panelLogicalWidth / 720, 2);
    await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible();
    await page.waitForTimeout(260);
    const settingsRect = await page.getByTestId('settings-panel').boundingBox();
    expect(settingsRect).not.toBeNull(); expect(settingsRect!.width / geometry.virtualStage.height).toBeCloseTo(panelLogicalWidth / 720, 2);
    await expect(page.getByTestId('developer-panel')).toHaveCount(1);
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-settings.png`) });
  });
}
