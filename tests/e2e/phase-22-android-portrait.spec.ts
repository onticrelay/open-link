import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-22-android-portrait';
const profiles = {
  compact: { width: 360, height: 720, top: 24, bottom: 24 },
  standardShort: { width: 360, height: 800, top: 24, bottom: 24 },
  legacyTall: { width: 375, height: 812, top: 24, bottom: 24 },
  standard: { width: 390, height: 844, top: 28, bottom: 24 },
  commonLarge: { width: 412, height: 915, top: 28, bottom: 28 },
  large: { width: 432, height: 960, top: 32, bottom: 28 },
} as const;

async function prepareAndroid(page: Page, profile: typeof profiles[keyof typeof profiles], language: 'en' | 'zh-CN' = 'en', stage = 10): Promise<void> {
  await page.setViewportSize({ width: profile.width, height: profile.height });
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, locale, stageNumber }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language: locale }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: stageNumber, highestStageReached: stageNumber, totalStagesCompleted: Math.max(0, stageNumber - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-22', androidRelease: '15', sdkInt: 35, webView: 'synthetic', physicalWidthPx: metrics.width * 3, physicalHeightPx: metrics.height * 3, windowWidthPx: metrics.width * 3, windowHeightPx: metrics.height * 3, webViewWidthPx: metrics.width * 3, webViewHeightPx: metrics.height * 3, density: 3, safeTopPx: metrics.top * 3, safeRightPx: 0, safeBottomPx: metrics.bottom * 3, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * 3, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: profile, locale: language, stageNumber: stage });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; });
}

async function play(page: Page): Promise<void> {
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

const rectInside = async (page: Page, selector: string) => page.locator(selector).evaluate((node) => {
  const rect = node.getBoundingClientRect();
  return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height, viewportWidth: innerWidth, viewportHeight: innerHeight };
});

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

for (const [name, profile] of Object.entries(profiles)) test(`${name} portrait gameplay contract`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profile); await play(page);
  const geometry = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    const hud = rect('[data-testid="game-hud"]'); const boardRect = rect('[data-testid="game-board"]'); const toolbar = rect('.ui-toolbar'); const tile = rect('.tile'); const controls = [...document.querySelectorAll<HTMLElement>('.ui-toolbar button')].map((button) => button.getBoundingClientRect());
    return { profile: document.querySelector<HTMLElement>('#app')!.dataset.deviceProfile, layout: document.querySelector<HTMLElement>('.game')!.dataset.layout, rows: board.dataset.rows, columns: board.dataset.columns, hud: { top: hud.top, bottom: hud.bottom }, board: { top: boardRect.top, bottom: boardRect.bottom, width: boardRect.width, height: boardRect.height }, toolbar: { top: toolbar.top, bottom: toolbar.bottom }, controls: controls.map(({ top, bottom, width, height }) => ({ top, bottom, width, height })), tile: { width: tile.width, height: tile.height }, hit: { width: tile.width, height: tile.height }, safeBottom: getComputedStyle(document.documentElement).getPropertyValue('--android-safe-area-bottom') };
  });
  console.log(`PHASE22 ${name} ${JSON.stringify(geometry)}`);
  expect(geometry).toMatchObject({ profile: 'mobile', layout: 'mobile-portrait', rows: '8', columns: '6' });
  expect(geometry.board.top).toBeGreaterThanOrEqual(geometry.hud.bottom);
  expect(geometry.toolbar.top).toBeGreaterThanOrEqual(geometry.board.bottom);
  expect(geometry.tile.width).toBeGreaterThanOrEqual(48);
  for (const control of geometry.controls) { expect(control.height).toBeGreaterThanOrEqual(48); expect(control.bottom).toBeLessThanOrEqual(profile.height - profile.bottom + 1); }
  await page.screenshot({ path: `${artifacts}/${name}-gameplay.png` });
});

for (const state of [{ name: 'dense', stage: 10 }, { name: 'sparse', stage: 1 }, { name: 'irregular', stage: 14 }] as const) test(`standard ${state.name} mask keeps stable board geometry`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profiles.standard, 'en', state.stage); await play(page);
  const board = await rectInside(page, '[data-testid="game-board"]');
  expect(board.width).toBeGreaterThan(300); expect(board.height).toBeGreaterThan(400);
  await page.screenshot({ path: `${artifacts}/standard-gameplay-${state.name}.png` });
});

for (const locale of ['en', 'zh-CN'] as const) test(`standard portrait Start Screen is safe in ${locale}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profiles.standard, locale);
  for (const id of ['play-button', 'continue-button', 'menu-settings-button', 'exit-button']) {
    const rect = await rectInside(page, `[data-testid="${id}"]`); expect(rect.left).toBeGreaterThanOrEqual(0); expect(rect.right).toBeLessThanOrEqual(rect.viewportWidth); expect(rect.bottom).toBeLessThanOrEqual(rect.viewportHeight);
  }
  await page.screenshot({ path: `${artifacts}/standard-start-${locale === 'en' ? 'en' : 'cn'}.png` });
});

test('standard portrait modals and result actions remain contained', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profiles.standard); await play(page);
  await page.getByTestId('pause-button').click(); await expect(page.getByTestId('pause-panel')).toBeVisible(); await page.waitForTimeout(300); await page.screenshot({ path: `${artifacts}/standard-pause.png` });
  await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible(); await page.waitForTimeout(300); await page.screenshot({ path: `${artifacts}/standard-settings-en.png` });
  for (const id of ['settings-default-button', 'settings-back-button']) { const rect = await rectInside(page, `[data-testid="${id}"]`); expect(rect.left).toBeGreaterThanOrEqual(0); expect(rect.right).toBeLessThanOrEqual(rect.viewportWidth); }
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('.result-dialog')).toBeVisible(); await page.waitForTimeout(1500); await page.screenshot({ path: `${artifacts}/standard-victory.png` });
});

test('standard portrait Chinese Settings and Failure remain contained', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profiles.standard, 'zh-CN'); await play(page);
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click(); await expect(page.getByTestId('settings-panel')).toBeVisible(); await page.waitForTimeout(300); await page.screenshot({ path: `${artifacts}/standard-settings-cn.png` });
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click(); await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await expect(page.locator('.result-dialog')).toBeVisible(); await page.waitForTimeout(400); await page.screenshot({ path: `${artifacts}/standard-failure.png` });
});

test('standard diagnostic viewport and gesture inset remain intact', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Android touch profile only');
  await prepareAndroid(page, profiles.standard); await play(page);
  await page.screenshot({ path: `${artifacts}/standard-full-viewport.png` });
  await page.evaluate(() => document.documentElement.setAttribute('data-safe-area-diagnostic', 'true'));
  await page.screenshot({ path: `${artifacts}/standard-gesture-inset.png` });
});

test('frozen Desktop and Tablet profiles remain isolated', async ({ page }, testInfo) => {
  if (testInfo.project.name.includes('desktop')) {
    await disableImmersiveApis(page); await page.setViewportSize({ width: 1920, height: 1080 }); await page.goto('./'); await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; }); await play(page);
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'desktop'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '15'); await page.screenshot({ path: `${artifacts}/desktop-1920x1080-smoke.png` }); return;
  }
  await disableImmersiveApis(page); await page.setViewportSize({ width: 1024, height: 768 }); await page.goto('./'); await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; }); await play(page);
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'tablet'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '8'); await page.screenshot({ path: `${artifacts}/tablet-1024x768-smoke.png` });
});
