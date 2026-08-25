import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { ANDROID_PHONE_LOGICAL_VIEWPORTS, type AndroidPhoneViewport } from './android-phone-matrix';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-23-5-android-settings-final-polish';
type Locale = 'en' | 'zh-CN';

async function openGame(page: Page, phone: AndroidPhoneViewport, locale: Locale): Promise<void> {
  await page.setViewportSize(phone); await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, language }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 4, highestStageReached: 4, totalStagesCompleted: 3, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const density = 3; const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-23-5', sdkInt: 35, density, physicalWidthPx: metrics.width * density, physicalHeightPx: metrics.height * density, windowWidthPx: metrics.width * density, windowHeightPx: metrics.height * density, webViewWidthPx: metrics.width * density, webViewHeightPx: metrics.height * density, safeTopPx: metrics.top * density, safeRightPx: 0, safeBottomPx: metrics.bottom * density, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * density, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, language: locale });
  await page.goto('./'); await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; }); await page.getByTestId('play-button').click();
}

async function settings(page: Page): Promise<void> { await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible(); await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))); await page.waitForTimeout(300); }
async function result(page: Page, kind: 'win' | 'lose'): Promise<void> { if (await page.locator('#app').evaluate((app) => app.classList.contains('status-paused'))) await page.getByTestId('resume-button').click(); else { await page.getByTestId('pause-button').click(); await page.getByTestId('resume-button').click(); } await page.getByTestId(kind === 'win' ? 'developer-win' : 'developer-lose').evaluate((button: HTMLButtonElement) => button.click()); if (kind === 'win') await page.waitForTimeout(900); await expect(page.locator(kind === 'win' ? '#app.status-won .result-dialog' : '#app.status-lost .result-dialog')).toBeVisible(); }

test.beforeAll(() => ['synthetic', 'desktop', 'tablet'].forEach((directory) => mkdirSync(`${artifacts}/${directory}`, { recursive: true })));

for (const phone of ANDROID_PHONE_LOGICAL_VIEWPORTS) {
  test(`${phone.name} Settings EN is optically centered, contained, and uses RESTORE`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile')); await openGame(page, phone, 'en'); await settings(page);
    const layout = await page.evaluate(() => { const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON(); return { panel: rect('[data-testid=settings-panel]'), slot: rect('.ui-art-panel--settings .ui-art-panel__title-slot'), title: rect('.ui-art-panel--settings .ui-art-panel__title'), actions: rect('.ui-settings-actions'), buttons: [...document.querySelectorAll<HTMLElement>('.ui-settings-actions button')].map((button) => ({ ...button.getBoundingClientRect().toJSON(), minHeight: getComputedStyle(button).minHeight })), overflow: document.documentElement.scrollWidth - innerWidth }; });
    await expect(page.getByTestId('settings-default-button')).toHaveText('RESTORE'); expect(layout.overflow).toBeLessThanOrEqual(0); expect(layout.title.y).toBeGreaterThanOrEqual(layout.slot.y); expect(layout.title.y + layout.title.height).toBeLessThanOrEqual(layout.slot.y + layout.slot.height); expect(layout.title.y + layout.title.height / 2).toBeGreaterThanOrEqual(layout.slot.y + layout.slot.height / 2 - .1); expect(layout.actions.y + layout.actions.height).toBeLessThan(layout.panel.y + layout.panel.height - 20); for (const button of layout.buttons) expect(Number.parseFloat(button.minHeight)).toBeGreaterThanOrEqual(48);
    await page.screenshot({ path: `${artifacts}/synthetic/${phone.name}-settings-en.png` });
  });
}

test('360x720 Settings zh-CN uses 恢复 with the same title structure', async ({ page }, testInfo) => { test.skip(!testInfo.project.name.includes('mobile')); await openGame(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'zh-CN'); await settings(page); await expect(page.getByTestId('settings-default-button')).toHaveText('恢复'); await page.screenshot({ path: `${artifacts}/synthetic/360x720-settings-zh-cn.png` }); });

test('360x720 frozen Android state references', async ({ page }, testInfo) => { test.skip(!testInfo.project.name.includes('mobile')); await openGame(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'en'); await page.screenshot({ path: `${artifacts}/synthetic/360x720-gameplay-baseline.png` }); await page.getByTestId('pause-button').click(); await page.screenshot({ path: `${artifacts}/synthetic/360x720-pause-en.png` }); await page.getByTestId('pause-settings-button').click(); await page.getByTestId('settings-back-button').click(); await result(page, 'win'); await page.screenshot({ path: `${artifacts}/synthetic/360x720-victory-en.png` }); });

test('360x720 frozen Android Failure reference', async ({ page }, testInfo) => { test.skip(!testInfo.project.name.includes('mobile')); await openGame(page, ANDROID_PHONE_LOGICAL_VIEWPORTS[0], 'en'); await result(page, 'lose'); await page.screenshot({ path: `${artifacts}/synthetic/360x720-failure-en.png` }); });
