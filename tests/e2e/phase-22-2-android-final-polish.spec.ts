import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-22-2-android-final-polish';
const phones = [
  { name: '360x720', width: 360, height: 720, top: 24, bottom: 24 },
  { name: '360x800', width: 360, height: 800, top: 24, bottom: 24 },
  { name: '375x812', width: 375, height: 812, top: 24, bottom: 24 },
  { name: '390x844', width: 390, height: 844, top: 28, bottom: 24 },
  { name: '412x915', width: 412, height: 915, top: 28, bottom: 28 },
  { name: '432x960', width: 432, height: 960, top: 32, bottom: 28 },
] as const;

async function openAndroid(page: Page, phone: typeof phones[number], stage: number, language: 'en' | 'zh-CN' = 'en') {
  await page.setViewportSize(phone);
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, stageNumber, locale }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language: locale }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: stageNumber, highestStageReached: stageNumber, totalStagesCompleted: Math.max(0, stageNumber - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-22-2', sdkInt: 35, density: 3, physicalWidthPx: metrics.width * 3, physicalHeightPx: metrics.height * 3, windowWidthPx: metrics.width * 3, windowHeightPx: metrics.height * 3, webViewWidthPx: metrics.width * 3, webViewHeightPx: metrics.height * 3, safeTopPx: metrics.top * 3, safeRightPx: 0, safeBottomPx: metrics.bottom * 3, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * 3, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, stageNumber: stage, locale: language });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile').first()).toBeVisible();
}

async function captureModal(page: Page, state: 'failure' | 'settings', locale: 'en' | 'zh-CN', path: string) {
  await openAndroid(page, phones[0], 4, locale);
  if (state === 'settings') {
    await page.getByTestId('pause-button').click();
    await page.getByTestId('pause-settings-button').click();
    await expect(page.getByTestId('settings-panel')).toBeVisible();
  } else {
    await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click());
    await expect(page.locator('#app.status-lost .result-dialog')).toBeVisible();
  }
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.waitForTimeout(350);
  await page.screenshot({ path });
}

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

test('360x720 evidence and frozen gameplay geometry', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phones[0], 1);
  const read = () => page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    const boardRect = board.getBoundingClientRect();
    const tileRect = board.querySelector<HTMLElement>('.tile')!.getBoundingClientRect();
    const toolbarRect = document.querySelector<HTMLElement>('.ui-toolbar')!.getBoundingClientRect();
    const controls = [...document.querySelectorAll<HTMLElement>('.ui-toolbar button')].map((button) => {
      const rect = button.getBoundingClientRect();
      const plate = getComputedStyle(button, '::before');
      const face = getComputedStyle(button.querySelector('.ol-button__surface')!);
      return { width: rect.width, height: rect.height, plateTop: plate.top, plateLeft: plate.left, faceTop: face.top, shadow: face.filter };
    });
    return { rows: board.dataset.rows, columns: board.dataset.columns, active: board.querySelectorAll('.tile').length, board: { x: boardRect.x, y: boardRect.y, width: boardRect.width, height: boardRect.height }, tile: tileRect.width, toolbar: { x: toolbarRect.x, y: toolbarRect.y, width: toolbarRect.width, height: toolbarRect.height }, controls, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  const stage1 = await read();
  expect(stage1).toMatchObject({ rows: '8', columns: '6', active: 24, overflow: 0 });
  expect(stage1.tile).toBeGreaterThanOrEqual(48);
  for (const control of stage1.controls) { expect(control.height).toBeGreaterThanOrEqual(48); expect(parseFloat(control.plateTop)).toBeGreaterThanOrEqual(parseFloat(control.faceTop)); expect(control.plateLeft).toBe('0px'); }
  await expect(page.locator('.ui-hud__phone-stage')).toHaveText('Stage 1');
  await expect(page.locator('.ui-hud__phone-time-label')).toHaveText('Time');
  await page.screenshot({ path: `${artifacts}/360x720-stage1.png` });
  await page.screenshot({ path: `${artifacts}/360x720-bottom-toolbar.png` });

  await openAndroid(page, phones[0], 4);
  await expect(page.locator('.tile')).toHaveCount(48);
  const full = await read();
  expect(full.board).toEqual(stage1.board);
  expect(full.tile).toBe(stage1.tile);
  expect(full.toolbar).toEqual(stage1.toolbar);
  await page.screenshot({ path: `${artifacts}/360x720-full-48.png` });
});

test('360x720 localized Failure and Settings spacing evidence', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await captureModal(page, 'failure', 'en', `${artifacts}/360x720-failure-en.png`);
  await captureModal(page, 'failure', 'zh-CN', `${artifacts}/360x720-failure-zh-cn.png`);
  await captureModal(page, 'settings', 'en', `${artifacts}/360x720-settings-en.png`);
  await captureModal(page, 'settings', 'zh-CN', `${artifacts}/360x720-settings-zh-cn.png`);
  const actions = page.getByTestId('settings-panel').locator('.ui-settings-actions');
  await expect(actions).toBeVisible();
  for (const id of ['settings-default-button', 'settings-back-button']) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(48);
  }
});

for (const phone of phones) test(`${phone.name} responsive metrics`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phone, 4);
  const metrics = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
    const hud = rect('.ui-hud'); const board = rect('.board'); const toolbar = rect('.ui-toolbar');
    const controls = [...document.querySelectorAll<HTMLElement>('.ui-toolbar button')].map((button) => button.getBoundingClientRect());
    return { hud, board, toolbar, controls, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  expect(metrics.overflow).toBeLessThanOrEqual(0);
  expect(metrics.board.top).toBeGreaterThanOrEqual(metrics.hud.bottom);
  expect(metrics.toolbar.top).toBeGreaterThanOrEqual(metrics.board.bottom);
  for (const control of metrics.controls) expect(control.height).toBeGreaterThanOrEqual(48);
});

test('Pause and Victory regression evidence', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phones[0], 4);
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();
  await page.screenshot({ path: `${artifacts}/360x720-pause-en.png` });
  await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator('#app.status-won .result-dialog')).toBeVisible();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${artifacts}/360x720-victory-en.png` });
});

test('Desktop and Tablet selector isolation', async ({ page }, testInfo) => {
  await disableImmersiveApis(page);
  if (testInfo.project.name.includes('desktop')) {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('./');
    await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
    await page.screenshot({ path: `${artifacts}/desktop-1920x1080-start.png` });
    await page.getByTestId('play-button').click();
    await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'desktop');
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '15');
    await page.screenshot({ path: `${artifacts}/desktop-1920x1080-gameplay.png` });
    return;
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'tablet');
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '8');
  await page.screenshot({ path: `${artifacts}/tablet-1024x768-gameplay.png` });
});
