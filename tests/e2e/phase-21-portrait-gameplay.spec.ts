import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const profiles = [
  { name: 'compact', width: 360, height: 720, top: 24, bottom: 24 },
  { name: 'typical', width: 390, height: 844, top: 28, bottom: 24 },
  { name: 'roomy', width: 412, height: 915, top: 30, bottom: 26 },
] as const;

async function openPortraitAndroid(page: Page, profile: typeof profiles[number]): Promise<void> {
  await page.setViewportSize({ width: profile.width, height: profile.height });
  await disableImmersiveApis(page);
  await page.addInitScript((metrics) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language: 'en' }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-21-targeted', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: metrics.width, physicalHeightPx: metrics.height, windowWidthPx: metrics.width, windowHeightPx: metrics.height, webViewWidthPx: metrics.width, webViewHeightPx: metrics.height, density: 1, safeTopPx: metrics.top, safeRightPx: 0, safeBottomPx: metrics.bottom, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, profile);
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

for (const profile of profiles) {
  test(`${profile.name} portrait keeps gameplay in three stable zones`, async ({ page }) => {
    await openPortraitAndroid(page, profile);
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '8');
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '6');
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      const root = rect('[data-testid="virtual-game-stage"]');
      const hud = rect('.ui-hud');
      const board = rect('[data-testid="game-board"]');
      const toolbar = rect('.ui-toolbar');
      const tile = rect('.tile');
      return { root, hud, board, toolbar, tile, viewport: { width: innerWidth, height: innerHeight } };
    });
    expect(Math.abs(geometry.root.width - geometry.viewport.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.root.height - geometry.viewport.height)).toBeLessThanOrEqual(1);
    expect(geometry.board.top - geometry.hud.bottom).toBeGreaterThanOrEqual(6);
    expect(geometry.toolbar.top - geometry.board.bottom).toBeGreaterThanOrEqual(6);
    expect(geometry.tile.width).toBeGreaterThanOrEqual(48);
    expect(geometry.tile.height).toBeGreaterThanOrEqual(48);
    expect(geometry.toolbar.bottom).toBeLessThanOrEqual(profile.height);
  });
}
