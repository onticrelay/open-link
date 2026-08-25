import { expect, test, type Locator, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const geometries = [
  { name: 'compact', width: 725, height: 338, left: 57, right: 30, bottom: 32 },
  { name: 'typical', width: 844, height: 390, left: 28, right: 20, bottom: 24 },
  { name: 'roomy', width: 932, height: 430, left: 30, right: 22, bottom: 26 },
] as const;
const locales = ['zh-CN', 'en'] as const;

async function openAndroid(page: Page, geometry: typeof geometries[number], locale: typeof locales[number]): Promise<void> {
  await page.setViewportSize({ width: geometry.width, height: geometry.height });
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, language }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'playwright-phase-20-4', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: metrics.width, physicalHeightPx: metrics.height, windowWidthPx: metrics.width, windowHeightPx: metrics.height, webViewWidthPx: metrics.width, webViewHeightPx: metrics.height, density: 1, safeTopPx: 0, safeRightPx: metrics.right, safeBottomPx: metrics.bottom, safeLeftPx: metrics.left, gestureTopPx: 0, gestureRightPx: metrics.right, gestureBottomPx: metrics.bottom, gestureLeftPx: metrics.left, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: geometry, language: locale });
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

async function expectInside(surface: Locator, interior: Locator, margin = 0): Promise<void> {
  const [s, i] = await Promise.all([surface.boundingBox(), interior.boundingBox()]);
  expect(s).not.toBeNull(); expect(i).not.toBeNull();
  expect(s!.x).toBeGreaterThanOrEqual(i!.x + margin - .75);
  expect(s!.y).toBeGreaterThanOrEqual(i!.y + margin - .75);
  expect(s!.x + s!.width).toBeLessThanOrEqual(i!.x + i!.width - margin + .75);
  expect(s!.y + s!.height).toBeLessThanOrEqual(i!.y + i!.height - margin + .75);
}

async function expectLabelFits(button: Locator): Promise<void> {
  const fit = await button.locator('.ol-button__label').evaluate((label) => ({ client: label.clientWidth, scroll: label.scrollWidth }));
  expect(fit.scroll).toBeLessThanOrEqual(fit.client + 1);
}

for (const geometry of geometries) for (const locale of locales) {
  test(`${geometry.name} Android dialogs keep ${locale} surfaces inside painted artwork`, async ({ page }) => {
    await openAndroid(page, geometry, locale);
    await page.getByTestId('pause-button').click();
    await page.waitForTimeout(300);
    const pauseInterior = page.getByTestId('pause-painted-interior');
    for (const id of ['resume-button', 'pause-settings-button', 'pause-menu-main-menu-button']) {
      const button = page.getByTestId(id); await expectInside(button.locator('.ol-button__surface'), pauseInterior); await expectLabelFits(button);
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    await page.getByTestId('pause-settings-button').click();
    await page.waitForTimeout(300);
    const settingsInterior = page.getByTestId('settings-painted-interior');
    for (const id of ['settings-music', 'settings-sound', 'settings-language']) await expectInside(page.getByTestId(id), settingsInterior);
    for (const id of ['settings-default-button', 'settings-back-button']) {
      const button = page.getByTestId(id); await expectInside(button.locator('.ol-button__surface'), settingsInterior, 3); await expectLabelFits(button);
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }

    await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
    await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('#app')).toHaveClass(/status-won/); await page.waitForTimeout(700);
    const resultInterior = page.getByTestId('result-painted-interior');
    for (const id of ['next-level-button', 'menu-return-button']) { const button = page.getByTestId(id); await expectInside(button.locator('.ol-button__surface'), resultInterior); await expectLabelFits(button); }
    await page.getByTestId('next-level-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/);
    await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('#app')).toHaveClass(/status-lost/);
    for (const id of ['next-level-button', 'menu-return-button']) { const button = page.getByTestId(id); await expectInside(button.locator('.ol-button__surface'), resultInterior); await expectLabelFits(button); }
  });
}
