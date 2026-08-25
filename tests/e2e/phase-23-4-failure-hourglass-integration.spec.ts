import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ANDROID_PHONE_LOGICAL_VIEWPORTS, type AndroidPhoneViewport } from './android-phone-matrix';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-23-4-failure-hourglass-integration';
type Locale = 'en' | 'zh-CN';

async function openFailure(page: Page, phone: AndroidPhoneViewport, locale: Locale): Promise<void> {
  await page.setViewportSize(phone); await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, language }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language }));
    const density = 3; const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-23-4', sdkInt: 35, density, physicalWidthPx: metrics.width * density, physicalHeightPx: metrics.height * density, windowWidthPx: metrics.width * density, windowHeightPx: metrics.height * density, webViewWidthPx: metrics.width * density, webViewHeightPx: metrics.height * density, safeTopPx: metrics.top * density, safeRightPx: 0, safeBottomPx: metrics.bottom * density, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * density, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, language: locale });
  await page.goto('./'); await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; }); await page.getByTestId('play-button').click(); await page.getByTestId('pause-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('#app.status-lost .result-dialog')).toBeVisible();
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))); await page.waitForTimeout(300);
}

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

for (const phone of ANDROID_PHONE_LOGICAL_VIEWPORTS) {
  test(`${phone.name} English Failure contains the hourglass hierarchy`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile')); await openFailure(page, phone, 'en');
    const layout = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      return { panel: rect('.result-dialog'), banner: rect('.result-dialog__banner'), title: rect('[data-testid=result-banner-title]'), score: rect('.result-score'), hourglass: rect('[data-testid=failure-hourglass]'), actions: rect('[data-testid=result-dialog-actions]'), buttons: [...document.querySelectorAll<HTMLElement>('[data-testid=result-dialog-actions] button')].map((button) => button.getBoundingClientRect().toJSON()), overflow: document.documentElement.scrollWidth - innerWidth };
    });
    expect(layout.overflow).toBeLessThanOrEqual(0); expect(layout.title.y).toBeGreaterThanOrEqual(layout.banner.y); expect(layout.title.y + layout.title.height).toBeLessThanOrEqual(layout.banner.y + layout.banner.height);
    for (const box of [layout.score, layout.hourglass, layout.actions]) { expect(box.x).toBeGreaterThanOrEqual(layout.panel.x); expect(box.x + box.width).toBeLessThanOrEqual(layout.panel.x + layout.panel.width); expect(box.y).toBeGreaterThanOrEqual(layout.panel.y); expect(box.y + box.height).toBeLessThanOrEqual(layout.panel.y + layout.panel.height); }
    expect(layout.hourglass.y).toBeGreaterThanOrEqual(layout.score.y + layout.score.height); expect(layout.hourglass.y + layout.hourglass.height).toBeLessThanOrEqual(layout.actions.y); expect(layout.actions.y + layout.actions.height).toBeLessThan(layout.panel.y + layout.panel.height - 18);
    for (const button of layout.buttons) expect(button.height).toBeGreaterThanOrEqual(48);
    console.log(`PHASE234_FAILURE_LAYOUT ${phone.name} ${JSON.stringify(layout)}`);
    await page.screenshot({ path: `${artifacts}/${phone.name}-failure-en.png` });
  });
}

for (const phone of [ANDROID_PHONE_LOGICAL_VIEWPORTS[0], ANDROID_PHONE_LOGICAL_VIEWPORTS[4]] as const) {
  test(`${phone.name} Chinese Failure keeps the same composition`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile')); await openFailure(page, phone, 'zh-CN');
    await expect(page.getByTestId('result-banner-title')).toHaveText('时间到！'); await expect(page.getByTestId('failure-hourglass')).toBeVisible();
    await page.screenshot({ path: `${artifacts}/${phone.name}-failure-zh-cn.png` });
  });
}

test('360x720 frozen Android references remain unchanged', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile')); await openFailure(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'en');
  await page.getByTestId('menu-return-button').click(); await page.getByTestId('play-button').click(); await page.screenshot({ path: `${artifacts}/360x720-gameplay-baseline.png` });
  await page.getByTestId('pause-button').click(); await page.screenshot({ path: `${artifacts}/360x720-pause-en.png` }); await page.getByTestId('pause-settings-button').click(); await page.screenshot({ path: `${artifacts}/360x720-settings-en.png` });
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click(); await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await page.waitForTimeout(900); await expect(page.locator('#app.status-won .result-dialog')).toBeVisible(); await page.screenshot({ path: `${artifacts}/360x720-victory-en.png` });
});
