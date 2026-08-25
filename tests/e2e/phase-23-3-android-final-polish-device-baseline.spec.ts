import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ANDROID_PHONE_LOGICAL_VIEWPORTS, type AndroidPhoneViewport } from './android-phone-matrix';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-23-3-android-final-polish-device-baseline';
type Locale = 'en' | 'zh-CN';

async function openAndroid(page: Page, phone: AndroidPhoneViewport, locale: Locale, stage = 4): Promise<void> {
  await page.setViewportSize(phone);
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, language, selectedStage }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: selectedStage, highestStageReached: selectedStage, totalStagesCompleted: Math.max(0, selectedStage - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const density = 3;
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-23-3', sdkInt: 35, density, physicalWidthPx: metrics.width * density, physicalHeightPx: metrics.height * density, windowWidthPx: metrics.width * density, windowHeightPx: metrics.height * density, webViewWidthPx: metrics.width * density, webViewHeightPx: metrics.height * density, safeTopPx: metrics.top * density, safeRightPx: 0, safeBottomPx: metrics.bottom * density, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * density, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, language: locale, selectedStage: stage });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile').first()).toBeVisible();
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.waitForTimeout(300);
}

async function showSettings(page: Page): Promise<void> {
  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-settings-button').click();
  await expect(page.getByTestId('settings-panel')).toBeVisible();
  await settle(page);
}

async function showResult(page: Page, result: 'victory' | 'failure'): Promise<void> {
  await page.getByTestId(result === 'victory' ? 'developer-win' : 'developer-lose').evaluate((button: HTMLButtonElement) => button.click());
  if (result === 'victory') await page.waitForTimeout(900);
  await expect(page.locator(result === 'victory' ? '#app.status-won .result-dialog' : '#app.status-lost .result-dialog')).toBeVisible();
  await settle(page);
}

test.beforeAll(() => ['synthetic', 'desktop', 'tablet'].forEach((directory) => mkdirSync(`${artifacts}/${directory}`, { recursive: true })));

for (const phone of ANDROID_PHONE_LOGICAL_VIEWPORTS) {
  for (const locale of ['en', 'zh-CN'] as const) {
    test(`${phone.name} Settings ${locale} has centered title, compact label, and 48px hit regions`, async ({ page }, testInfo) => {
      test.skip(!testInfo.project.name.includes('mobile'));
      await openAndroid(page, phone, locale);
      await showSettings(page);
      await expect(page.getByTestId('settings-default-button')).toHaveText(locale === 'en' ? 'RESTORE' : '恢复');
      const measurement = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
        const panel = rect('[data-testid=settings-panel]'); const slot = rect('.ui-art-panel--settings .ui-art-panel__title-slot'); const title = rect('.ui-art-panel--settings .ui-art-panel__title');
        const actions = rect('.ui-settings-actions'); const restore = rect('[data-testid=settings-default-button]'); const back = rect('[data-testid=settings-back-button]');
        return { panel, slot, title, actions, restore, back, controls: ['settings-music', 'settings-sound', 'settings-language'].map((id) => rect(`[data-testid=${id}]`)), overflow: document.documentElement.scrollWidth - innerWidth };
      });
      expect(measurement.overflow).toBeLessThanOrEqual(0);
      expect(measurement.title.y).toBeGreaterThanOrEqual(measurement.slot.y);
      expect(measurement.title.y + measurement.title.height).toBeLessThanOrEqual(measurement.slot.y + measurement.slot.height);
      expect(measurement.title.y + measurement.title.height / 2).toBeGreaterThan(measurement.slot.y + measurement.slot.height / 2 - 1);
      for (const control of measurement.controls) expect(control.height).toBeGreaterThanOrEqual(48);
      expect(measurement.restore.height).toBeGreaterThanOrEqual(48); expect(measurement.back.height).toBeGreaterThanOrEqual(48);
      expect(measurement.actions.y + measurement.actions.height).toBeLessThan(measurement.panel.y + measurement.panel.height - 20);
      if ((phone.name === '360x720' && (locale === 'en' || locale === 'zh-CN')) || (locale === 'en' && (phone.name === '412x915' || phone.name === '432x960'))) await page.screenshot({ path: `${artifacts}/synthetic/${phone.name}-settings-${locale === 'en' ? 'en' : 'zh-cn'}.png` });
    });
  }
}

test('360x720 Failure remains contained without a placeholder', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'en'); await showResult(page, 'failure');
  await expect(page.getByTestId('result-banner-title')).toHaveText("TIME'S UP!");
  await expect(page.locator('.result-dialog img, .result-dialog [data-testid*=failure-visual]')).toHaveCount(1);
  await page.screenshot({ path: `${artifacts}/synthetic/360x720-failure-en.png` });
});

test('360x720 Victory remains unchanged', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'en'); await showResult(page, 'victory');
  await expect(page.getByTestId('result-banner-title')).toHaveText('VICTORY!'); await page.screenshot({ path: `${artifacts}/synthetic/360x720-victory-en.png` });
});

for (const profile of [{ name: 'desktop', width: 1920, height: 1080 }, { name: 'tablet', width: 1024, height: 768 }] as const) {
  test(`${profile.name} frozen Settings and Failure evidence`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes(profile.name));
    await disableImmersiveApis(page); await page.setViewportSize(profile); await page.goto('./'); await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
    await page.getByTestId('play-button').click(); await page.screenshot({ path: `${artifacts}/${profile.name}/gameplay.png` });
    await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click();
    await expect(page.getByTestId('settings-default-button')).toHaveText('RESTORE DEFAULTS'); await page.screenshot({ path: `${artifacts}/${profile.name}/settings.png` });
    await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click(); await showResult(page, 'failure'); await page.screenshot({ path: `${artifacts}/${profile.name}/failure.png` });
  });
  test(`${profile.name} frozen Victory evidence`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes(profile.name));
    await disableImmersiveApis(page); await page.setViewportSize(profile); await page.goto('./'); await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
    await page.getByTestId('play-button').click(); await page.getByTestId('pause-button').click(); await page.getByTestId('resume-button').click(); await showResult(page, 'victory'); await page.screenshot({ path: `${artifacts}/${profile.name}/victory.png` });
  });
}
