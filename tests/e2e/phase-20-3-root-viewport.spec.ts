import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifactRoot = 'artifacts/phase-20-3-emulator';
const geometries = [
  { name: 'compact', width: 725, height: 338, left: 24, right: 0, bottom: 18 },
  { name: 'typical', width: 844, height: 390, left: 28, right: 0, bottom: 20 },
  { name: 'roomy', width: 932, height: 430, left: 30, right: 0, bottom: 22 },
] as const;

async function installAndroidBridge(page: Page, geometry: typeof geometries[number]): Promise<void> {
  await page.addInitScript((metrics) => {
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'playwright-phase-20-3', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: metrics.width, physicalHeightPx: metrics.height, windowWidthPx: metrics.width, windowHeightPx: metrics.height, webViewWidthPx: metrics.width, webViewHeightPx: metrics.height, density: 1, safeTopPx: 0, safeRightPx: metrics.right, safeBottomPx: metrics.bottom, safeLeftPx: metrics.left, gestureTopPx: 0, gestureRightPx: metrics.right, gestureBottomPx: metrics.bottom, gestureLeftPx: metrics.left, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, geometry);
}

async function openStart(page: Page, geometry: typeof geometries[number]): Promise<void> {
  await page.setViewportSize({ width: geometry.width, height: geometry.height });
  await disableImmersiveApis(page);
  await installAndroidBridge(page, geometry);
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-runtime', 'android-app');
}

test('Android uses one physical visual root and safe interactive composition', async ({ page }) => {
  for (const geometry of geometries) {
    await openStart(page, geometry);
    const start = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      return { html: box('html'), body: box('body'), app: box('#app'), shell: box('.app-shell'), wrapper: box('.game-scale-wrapper'), stage: box('.virtual-game-stage'), start: box('[data-testid="start-screen"]') };
    });
    for (const rect of Object.values(start)) { expect(rect.x).toBeCloseTo(0, 1); expect(rect.y).toBeCloseTo(0, 1); expect(rect.width).toBeCloseTo(geometry.width, 1); expect(rect.height).toBeCloseTo(geometry.height, 1); }

    await page.getByTestId('play-button').click();
    await expect(page.locator('.tile img').first()).toBeVisible();
    const gameplay = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      return { presentation: box('[data-testid="game-presentation"]'), hud: box('.ui-hud'), board: box('[data-testid="game-board"]'), toolbar: box('.ui-toolbar') };
    });
    expect(gameplay.presentation.x).toBeCloseTo(0, 1); expect(gameplay.presentation.width).toBeCloseTo(geometry.width, 1);
    expect(gameplay.hud.top).toBeGreaterThanOrEqual(0); expect(gameplay.toolbar.bottom).toBeLessThanOrEqual(geometry.height - geometry.bottom + 1);
    expect(gameplay.board.bottom).toBeLessThanOrEqual(gameplay.toolbar.top + 1);

    await page.getByTestId('pause-button').click();
    const overlay = await page.getByTestId('status-overlay').boundingBox();
    expect(overlay).toEqual({ x: 0, y: 0, width: geometry.width, height: geometry.height });
    await page.screenshot({ path: `${artifactRoot}/${geometry.name}-pause.png` });
  }
});

test('captures the complete typical Android visual matrix', async ({ page }) => {
  const geometry = geometries[1]; await openStart(page, geometry);
  await page.screenshot({ path: `${artifactRoot}/typical-start.png` });
  await page.getByTestId('play-button').click(); await expect(page.locator('.tile img').first()).toBeVisible();
  await page.screenshot({ path: `${artifactRoot}/typical-gameplay.png` });
  await page.getByTestId('pause-button').click(); await page.screenshot({ path: `${artifactRoot}/typical-pause.png` });
  await page.getByTestId('pause-settings-button').click(); await page.screenshot({ path: `${artifactRoot}/typical-settings.png` });
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('#app')).toHaveClass(/status-won/); await page.waitForTimeout(700);
  await page.screenshot({ path: `${artifactRoot}/typical-victory.png` });
  await page.getByTestId('next-level-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/); await expect(page.locator('.tile img').first()).toBeVisible(); await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('#app')).toHaveClass(/status-lost/);
  await page.screenshot({ path: `${artifactRoot}/typical-failure.png` });
});
