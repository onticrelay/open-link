import { expect, test, type Page } from '@playwright/test';
import './phase-21-3-desktop-board-comparison.spec';
import './phase-21-3-1-final-width.spec';
import { disableImmersiveApis } from './helpers';

const artifactRoot = 'artifacts/platform-freeze';
const seed = 5370206;

async function openStage(page: Page, stage: number): Promise<void> {
  await disableImmersiveApis(page);
  await page.addInitScript(({ stageNumber, stageSeed }) => {
    localStorage.setItem('open-link.progress', JSON.stringify({
      schemaVersion: 2, currentStage: stageNumber, highestStageReached: stageNumber,
      totalStagesCompleted: Math.max(0, stageNumber - 1), currentStageSeed: stageSeed,
      stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10,
      lastDailyRewardDate: null,
    }));
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language: 'en' }));
  }, { stageNumber: stage, stageSeed: seed });
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
    const app = document.querySelector<HTMLElement>('#app')!;
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    return {
      viewport: { width: innerWidth, height: innerHeight }, profile: app.dataset.deviceProfile,
      layout: document.querySelector<HTMLElement>('.game')!.dataset.layout,
      hud: rect('[data-testid="game-hud"]'), boardZone: rect('.game-stage'), board: rect('[data-testid="game-board"]'),
      tile: rect('.tile'), toolbar: rect('.ui-toolbar'), rows: board.dataset.rows, columns: board.dataset.columns,
      phoneHudDisplay: getComputedStyle(document.querySelector<HTMLElement>('.ui-hud__phone')!).display,
      desktopHudDisplay: getComputedStyle(document.querySelector<HTMLElement>('.ui-hud__brand')!).display,
      mobileHudHeight: getComputedStyle(app).getPropertyValue('--mobile-hud-height').trim(),
    };
  });
}

async function hideDeveloperUi(page: Page): Promise<void> {
  await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; });
}

for (const viewport of [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
] as const) {
  test(`Desktop ${viewport.name} uses the restored gameplay scale`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only');
    await page.setViewportSize(viewport);
    await openStage(page, 10);
    const rendered = await geometry(page);
    console.log(`PHASE21_2_GEOMETRY ${viewport.name} ${JSON.stringify(rendered)}`);
    expect(rendered).toMatchObject({ profile: 'desktop', layout: 'desktop-wide', rows: '8', columns: '15', phoneHudDisplay: 'none' });
    expect(Math.abs(rendered.hud.top)).toBeLessThanOrEqual(1);
    expect(rendered.board.width).toBeGreaterThan(viewport.width * .52);
    expect(rendered.tile.width).toBeGreaterThanOrEqual(58);
    expect(rendered.toolbar.width).toBeGreaterThan(rendered.tile.width * 3.25);
    await hideDeveloperUi(page);
    await page.screenshot({ path: `${artifactRoot}/desktop-${viewport.name}-representative.png` });
  });
}

test('Desktop 1920x1080 Start, Pause, and Settings preserve large-screen presentation', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await disableImmersiveApis(page);
  await page.goto('./');
  await hideDeveloperUi(page);
  await page.screenshot({ path: `${artifactRoot}/desktop-1920x1080-start.png` });
  await page.getByTestId('play-button').click();
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();
  await page.screenshot({ path: `${artifactRoot}/desktop-1920x1080-pause.png` });
  await page.getByTestId('pause-settings-button').click();
  await expect(page.getByTestId('settings-panel')).toBeVisible();
  await page.screenshot({ path: `${artifactRoot}/desktop-1920x1080-settings.png` });
});

for (const viewport of [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
] as const) {
  test(`Desktop ${viewport.name} irregular mask remains inside the stable board zone`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only');
    await page.setViewportSize(viewport);
    await openStage(page, 14);
    await hideDeveloperUi(page);
    await page.screenshot({ path: `${artifactRoot}/desktop-${viewport.name}-irregular.png` });
  });
}

for (const state of [
  { name: 'sparse', stage: 1 },
  { name: 'dense', stage: 10 },
  { name: 'irregular', stage: 14 },
] as const) {
  test(`Desktop 1920x1080 keeps a stable footprint for ${state.name} masks`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only');
    await page.setViewportSize({ width: 1920, height: 1080 });
    await openStage(page, state.stage);
    const rendered = await geometry(page);
    expect(rendered.board.width).toBeGreaterThan(1920 * .55);
    expect(rendered.board.height).toBeGreaterThan(1080 * .72);
    await hideDeveloperUi(page);
    await page.screenshot({ path: `${artifactRoot}/desktop-1920x1080-${state.name}.png` });
  });
}

test('Touch Tablet remains isolated from Desktop scale', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Touch profile only');
  await page.setViewportSize({ width: 1024, height: 768 });
  await openStage(page, 10);
  const rendered = await geometry(page);
  expect(rendered).toMatchObject({ profile: 'tablet', rows: '6', columns: '8', phoneHudDisplay: 'none' });
  await hideDeveloperUi(page);
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-gameplay.png` });
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-panel')).toBeVisible();
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-pause.png` });
  await page.getByTestId('pause-settings-button').click();
  await expect(page.getByTestId('settings-panel')).toBeVisible();
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-settings.png` });
});

for (const viewport of [
  { width: 360, height: 720 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
] as const) test(`Synthetic Android Portrait ${viewport.width}x${viewport.height} remains isolated from Desktop scale`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Touch profile only');
  await page.addInitScript(() => {
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-21-2-smoke', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: 390, physicalHeightPx: 844, windowWidthPx: 390, windowHeightPx: 844, webViewWidthPx: 390, webViewHeightPx: 844, density: 1, safeTopPx: 28, safeRightPx: 0, safeBottomPx: 24, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: 24, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  });
  await page.setViewportSize(viewport);
  await openStage(page, 10);
  const rendered = await geometry(page);
  expect(rendered).toMatchObject({ profile: 'mobile', layout: 'mobile-portrait', rows: viewport.height >= 800 ? '10' : '9', columns: '5', phoneHudDisplay: 'grid' });
  expect(rendered.desktopHudDisplay).toBe('none');
  expect(rendered.mobileHudHeight).not.toBe('');
  await hideDeveloperUi(page);
  await page.screenshot({ path: `${artifactRoot}/android-${viewport.width}x${viewport.height}-portrait-smoke.png` });
});
