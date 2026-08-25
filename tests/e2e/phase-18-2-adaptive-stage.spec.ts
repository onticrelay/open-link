import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const viewports = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'android-915x412', width: 915, height: 412 },
  { name: 'iphone-844x390', width: 844, height: 390 },
  { name: 'iphone-932x430', width: 932, height: 430 },
  { name: 'ipad-1024x768', width: 1024, height: 768 },
  { name: 'reference-1280x720', width: 1280, height: 720 },
  { name: 'desktop-1366x768', width: 1366, height: 768 },
  { name: 'ultrawide-1600x720', width: 1600, height: 720 },
  { name: 'compact-1024x600', width: 1024, height: 600 },
] as const;

test.beforeEach(async ({ page }) => {
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
});

async function rect(page: Page, selector: string) {
  return page.locator(selector).evaluate((element) => element.getBoundingClientRect().toJSON());
}

for (const viewport of viewports) {
  test(`adaptive full-screen stage: ${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport); await page.goto('./'); await expect(page.getByTestId('start-screen')).toBeVisible();
    const startGeometry = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      const style = getComputedStyle(document.querySelector<HTMLElement>('.app-shell')!);
      const video = document.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video')!;
      return { viewport: { width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight }, stage: box('[data-testid="virtual-game-stage"]'), background: box('[data-testid="start-background-root"]'), video: box('.ui-start-menu__ambient-video'), videoFit: getComputedStyle(video).objectFit, scale: Number(style.getPropertyValue('--virtual-stage-scale')), logicalWidth: parseFloat(style.getPropertyValue('--virtual-stage-width')) };
    });
    const wide = startGeometry.viewport.width / startGeometry.viewport.height >= 16 / 9;
    expect(startGeometry.background.width).toBeCloseTo(startGeometry.viewport.width, 0); expect(startGeometry.background.height).toBeCloseTo(startGeometry.viewport.height, 0);
    expect(startGeometry.video.width).toBeCloseTo(startGeometry.viewport.width, 0); expect(startGeometry.video.height).toBeCloseTo(startGeometry.viewport.height, 0); expect(startGeometry.videoFit).toBe('cover');
    if (wide) { expect(startGeometry.stage.width).toBeCloseTo(startGeometry.viewport.width, 0); expect(startGeometry.stage.height).toBeCloseTo(startGeometry.viewport.height, 0); }
    else { expect(startGeometry.logicalWidth).toBeCloseTo(1280, 0); expect(startGeometry.stage.width).toBeCloseTo(startGeometry.viewport.width, 0); }
    for (const testId of ['play-button', 'continue-button', 'menu-settings-button']) {
      const control = await page.getByTestId(testId).boundingBox(); expect(control).not.toBeNull();
      expect(control!.x).toBeGreaterThanOrEqual(-0.5); expect(control!.x + control!.width).toBeLessThanOrEqual(startGeometry.viewport.width + 0.5);
    }
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-start.png`) });

    await page.getByTestId('play-button').click();
    const profile = await page.locator('#app').getAttribute('data-device-profile');
    const mobileTiles = viewport.width === 844 ? 64 : viewport.width === 1024 ? 76 : 68;
    const expectedTiles = profile === 'mobile' ? mobileTiles : profile === 'tablet' ? 48 : 96;
    await expect(page.locator('.tile')).toHaveCount(expectedTiles);
    const gameGeometry = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      const tile = document.querySelector<HTMLElement>('.tile')!;
      const base = document.querySelector<HTMLElement>('.world-background__image--base')!;
      return { viewport: { width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight }, backgroundRoot: box('[data-testid="world-background-root"]'), stage: box('[data-testid="virtual-game-stage"]'), board: box('[data-testid="game-board"]'), hud: box('.ui-hud'), toolbar: box('[data-testid="toolbar-root"]'), tileVisual: box('.tile'), tileLogical: tile.clientWidth, backgroundSize: getComputedStyle(base).backgroundSize };
    });
    expect(gameGeometry.backgroundRoot.width).toBeCloseTo(gameGeometry.viewport.width, 0); expect(gameGeometry.backgroundRoot.height).toBeCloseTo(gameGeometry.viewport.height, 0); expect(gameGeometry.backgroundSize).toBe('cover');
    expect(gameGeometry.board.left).toBeGreaterThanOrEqual(-0.5); expect(gameGeometry.board.right).toBeLessThanOrEqual(gameGeometry.viewport.width + 0.5); expect(gameGeometry.board.top).toBeGreaterThanOrEqual(-0.5); expect(gameGeometry.board.bottom).toBeLessThanOrEqual(gameGeometry.viewport.height + 0.5);
    expect(gameGeometry.tileLogical).toBeGreaterThanOrEqual(50); expect(Math.abs(gameGeometry.tileVisual.width - gameGeometry.tileVisual.height)).toBeLessThanOrEqual(1);
    for (const control of [gameGeometry.hud, gameGeometry.toolbar]) { expect(control.left).toBeGreaterThanOrEqual(-0.5); expect(control.right).toBeLessThanOrEqual(gameGeometry.viewport.width + 0.5); }
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-game.png`) });

    if (['android-915x412', 'iphone-844x390', 'iphone-932x430'].includes(viewport.name)) {
      await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-settings.png`) });
    }
  });
}

test('Phase 18.2 layout preserves the complete gameplay lifecycle', async ({ page }) => {
  await page.setViewportSize({ width: 915, height: 412 }); await page.goto('./'); await page.getByTestId('play-button').click();
  await expect(page.locator('.tile')).toHaveCount(await page.locator('#app').getAttribute('data-device-profile') === 'mobile' ? 68 : 96);
  await page.getByTestId('hint-button').click(); const hinted = page.locator('.tile.hinted'); await expect(hinted).toHaveCount(2);
  const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
  for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).dispatchEvent('pointerup');
  await expect(page.locator('.tile.removed')).toHaveCount(2);
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible();
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await page.getByTestId('developer-toggle').click();
  await page.getByTestId('developer-win').click(); await expect(page.locator('#app')).toHaveClass(/status-won/); await page.getByTestId('next-level-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await page.getByTestId('developer-lose').click(); await expect(page.locator('#app')).toHaveClass(/status-lost/); await page.getByTestId('next-level-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-menu-main-menu-button').click(); await expect(page.getByTestId('start-screen')).toBeVisible();
});
