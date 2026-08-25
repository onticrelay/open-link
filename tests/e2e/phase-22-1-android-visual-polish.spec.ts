import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-22-1-android-visual-polish';
const phones = [
  { name: '360x720', width: 360, height: 720, top: 24, bottom: 24 },
  { name: '360x800', width: 360, height: 800, top: 24, bottom: 24 },
  { name: '375x812', width: 375, height: 812, top: 24, bottom: 24 },
  { name: '390x844', width: 390, height: 844, top: 28, bottom: 24 },
  { name: '412x915', width: 412, height: 915, top: 28, bottom: 28 },
  { name: '432x960', width: 432, height: 960, top: 32, bottom: 28 },
] as const;

async function openAndroid(page: Page, phone: typeof phones[number], stage: number, locale: 'en' | 'zh-CN' = 'en') {
  await page.setViewportSize(phone);
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, stageNumber, language }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: stageNumber, highestStageReached: stageNumber, totalStagesCompleted: Math.max(0, stageNumber - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-22-1', sdkInt: 35, density: 3, physicalWidthPx: metrics.width * 3, physicalHeightPx: metrics.height * 3, windowWidthPx: metrics.width * 3, windowHeightPx: metrics.height * 3, webViewWidthPx: metrics.width * 3, webViewHeightPx: metrics.height * 3, safeTopPx: metrics.top * 3, safeRightPx: 0, safeBottomPx: metrics.bottom * 3, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * 3, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, stageNumber: stage, language: locale });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile').first()).toBeVisible();
}

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

test('Stage 1 and the full 48-cell reference share one Android board footprint', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  const phone = phones[3];
  await openAndroid(page, phone, 1);
  const read = () => page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    const rect = board.getBoundingClientRect();
    const occupied = [...board.querySelectorAll<HTMLElement>('.tile-cell')].map((cell) => cell.querySelector('.tile') ? '1' : '0');
    const tile = board.querySelector<HTMLElement>('.tile')!.getBoundingClientRect();
    return { rows: board.dataset.rows, columns: board.dataset.columns, active: board.querySelectorAll('.tile').length, cells: occupied.length, mask: occupied.join(''), board: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, tile: tile.width };
  });
  const stage1 = await read();
  expect(stage1).toMatchObject({ rows: '8', columns: '6', active: 24, cells: 48 });
  await page.screenshot({ path: `${artifacts}/stage1-gameplay.png` });

  await openAndroid(page, phone, 4);
  await expect(page.locator('.tile')).toHaveCount(48);
  const full = await read();
  expect(full).toMatchObject({ rows: '8', columns: '6', active: 48, cells: 48, mask: '1'.repeat(48) });
  expect(full.board).toEqual(stage1.board);
  expect(full.tile).toBe(stage1.tile);
  console.log(`PHASE22_1_STAGE1 ${JSON.stringify(stage1)}`);
  console.log(`PHASE22_1_FULL ${JSON.stringify(full)}`);
  await page.screenshot({ path: `${artifacts}/full-48-cell-gameplay.png` });
});

for (const phone of phones) test(`${phone.name} keeps the illustrated HUD and fixed toolbar zones contained`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phone, 4);
  const geometry = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
    const hud = rect('.ui-hud'); const board = rect('.board'); const toolbar = rect('.ui-toolbar'); const tile = rect('.tile');
    const controls = [...document.querySelectorAll<HTMLElement>('.ui-toolbar button')].map((button) => button.getBoundingClientRect().bottom);
    return { hud: { top: hud.top, bottom: hud.bottom, right: hud.right }, board: { top: board.top, bottom: board.bottom }, toolbar: { top: toolbar.top, bottom: toolbar.bottom, controlsBottom: Math.max(...controls) }, tile: tile.width, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  expect(geometry.hud.top).toBeGreaterThanOrEqual(phone.top - .5);
  expect(geometry.hud.right).toBeLessThanOrEqual(phone.width + .5);
  expect(geometry.board.top).toBeGreaterThanOrEqual(geometry.hud.bottom);
  expect(geometry.toolbar.top).toBeGreaterThanOrEqual(geometry.board.bottom);
  expect(geometry.toolbar.controlsBottom).toBeLessThanOrEqual(phone.height - phone.bottom + 1);
  expect(geometry.tile).toBeGreaterThanOrEqual(48);
  expect(geometry.overflow).toBeLessThanOrEqual(0);
});

for (const locale of ['en', 'zh-CN'] as const) test(`Android HUD remains contained in ${locale}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phones[3], 4, locale);
  await expect(page.locator('.ui-hud__phone-stage')).toHaveText(locale === 'en' ? 'Stage 4' : '第 4 关');
  await page.screenshot({ path: `${artifacts}/android-hud-${locale === 'en' ? 'en' : 'zh-cn'}.png` });
});

test('frozen Desktop and Tablet remain unchanged', async ({ page }, testInfo) => {
  await disableImmersiveApis(page);
  if (testInfo.project.name.includes('desktop')) {
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.goto('./'); await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
    await page.screenshot({ path: `${artifacts}/desktop-regression-start.png` }); await page.getByTestId('play-button').click();
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'desktop'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '15');
    await page.screenshot({ path: `${artifacts}/desktop-regression-gameplay.png` }); return;
  }
  await page.setViewportSize({ width: 1024, height: 768 }); await page.goto('./'); await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'tablet'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '8');
  await page.screenshot({ path: `${artifacts}/tablet-regression-gameplay.png` });
});
