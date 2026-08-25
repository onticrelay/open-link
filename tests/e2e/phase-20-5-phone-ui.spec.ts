import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const profiles = [
  { name: 'compact', width: 725, height: 338, left: 57, right: 30, bottom: 32 },
  { name: 'typical', width: 844, height: 390, left: 28, right: 20, bottom: 24 },
  { name: 'roomy', width: 932, height: 430, left: 30, right: 22, bottom: 26 },
] as const;

async function openAndroid(page: Page, profile: typeof profiles[number], language: 'zh-CN' | 'en'): Promise<void> {
  await page.setViewportSize({ width: profile.width, height: profile.height });
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, locale }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language: locale }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-20-5-targeted', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: metrics.width, physicalHeightPx: metrics.height, windowWidthPx: metrics.width, windowHeightPx: metrics.height, webViewWidthPx: metrics.width, webViewHeightPx: metrics.height, density: 1, safeTopPx: 0, safeRightPx: metrics.right, safeBottomPx: metrics.bottom, safeLeftPx: metrics.left, gestureTopPx: 0, gestureRightPx: metrics.right, gestureBottomPx: metrics.bottom, gestureLeftPx: metrics.left, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: profile, locale: language });
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

for (const profile of profiles) for (const language of ['zh-CN', 'en'] as const) {
  test(`${profile.name} ${language} uses phone zones and intrinsic dialog actions`, async ({ page }) => {
    await openAndroid(page, profile, language);
    const zones = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      const hud = rect('[data-testid="hud-root"]');
      const board = rect('[data-testid="game-board"]');
      const toolbar = rect('[data-testid="toolbar-root"]');
      return { hudBottom: hud.bottom, boardTop: board.top, boardBottom: board.bottom, toolbarTop: toolbar.top };
    });
    expect(zones.boardTop - zones.hudBottom).toBeGreaterThanOrEqual(5);
    expect(zones.toolbarTop - zones.boardBottom).toBeGreaterThanOrEqual(4);
    await page.getByTestId('pause-button').click();
    for (const id of ['resume-button', 'pause-settings-button', 'pause-menu-main-menu-button']) {
      const label = page.getByTestId(id).locator('.ol-button__label');
      expect(await label.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    }
    await page.getByTestId('pause-settings-button').click();
    await page.waitForTimeout(300);
    const columns = await page.locator('.ui-settings-row').evaluateAll((rows) => rows.map((row) => {
      const control = row.querySelector<HTMLElement>('input, select')!.getBoundingClientRect();
      return { left: control.left, right: control.right };
    }));
    expect(Math.max(...columns.map((item) => item.left)) - Math.min(...columns.map((item) => item.left))).toBeLessThan(1);
    expect(Math.max(...columns.map((item) => item.right)) - Math.min(...columns.map((item) => item.right))).toBeLessThan(1);
    for (const id of ['settings-default-button', 'settings-back-button']) {
      const button = page.getByTestId(id);
      const label = button.locator('.ol-button__label');
      expect(await label.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
}
