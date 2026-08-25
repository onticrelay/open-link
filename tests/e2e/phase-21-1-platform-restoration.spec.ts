import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifactRoot = 'artifacts/phase-21-1';
const stageTen = { schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

async function seedStageTen(page: Page): Promise<void> {
  await disableImmersiveApis(page);
  await page.addInitScript((progress) => {
    localStorage.setItem('open-link.progress', JSON.stringify(progress));
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language: 'en' }));
  }, stageTen);
}

async function openGameplay(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile img').first()).toBeVisible();
}

async function gameplayGeometry(page: Page) {
  return page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
    return {
      profile: document.querySelector<HTMLElement>('#app')!.dataset.deviceProfile,
      root: rect('[data-testid="virtual-game-stage"]'),
      hud: rect('[data-testid="game-hud"]'),
      board: rect('[data-testid="game-board"]'),
      tile: rect('.tile'),
      toolbar: rect('.ui-toolbar'),
      phoneHudDisplay: getComputedStyle(document.querySelector<HTMLElement>('.ui-hud__phone')!).display,
      rows: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.dataset.rows,
      columns: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.dataset.columns,
    };
  });
}

async function expectSettingsLabelsToFit(page: Page): Promise<void> {
  const labels = page.locator('.ui-settings-actions .ol-button__label');
  await expect(labels).toHaveCount(2);
  const fit = await labels.evaluateAll((nodes) => nodes.map((node) => ({
    text: node.textContent,
    clientWidth: (node as HTMLElement).clientWidth,
    scrollWidth: (node as HTMLElement).scrollWidth,
  })));
  expect(fit, JSON.stringify(fit)).toEqual(expect.arrayContaining([
    expect.objectContaining({ text: 'RESTORE DEFAULTS' }),
    expect.objectContaining({ text: 'BACK' }),
  ]));
  for (const label of fit) expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth + 1);
}

for (const viewport of [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'desktop-1366x768', width: 1366, height: 768 },
] as const) {
  test(`${viewport.name} preserves the large-screen landscape presentation`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only');
    await seedStageTen(page);
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.getByTestId('start-screen')).toBeVisible();
    await page.screenshot({ path: `${artifactRoot}/${viewport.name}-start.png` });
    await page.getByTestId('play-button').click();
    await expect(page.locator('.tile')).toHaveCount(96);
    const geometry = await gameplayGeometry(page);
    expect(geometry).toMatchObject({ profile: 'desktop', phoneHudDisplay: 'none', rows: '9', columns: '12' });
    expect(geometry.tile.width).toBeGreaterThanOrEqual(56);
    expect(geometry.board.width).toBeGreaterThan(viewport.width * .52);
    await page.screenshot({ path: `${artifactRoot}/${viewport.name}-gameplay.png` });
    if (viewport.width === 1920) {
      await page.getByTestId('pause-button').click();
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${artifactRoot}/${viewport.name}-pause.png` });
      await page.getByTestId('pause-settings-button').click();
      await page.waitForTimeout(250);
      await expectSettingsLabelsToFit(page);
      await page.screenshot({ path: `${artifactRoot}/${viewport.name}-settings.png` });
    }
  });
}

test('touch tablet preserves the 6x8 landscape presentation', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Touch-capable profile only');
  await seedStageTen(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await openGameplay(page);
  await expect(page.locator('.tile')).toHaveCount(48);
  const geometry = await gameplayGeometry(page);
  expect(geometry).toMatchObject({ profile: 'tablet', phoneHudDisplay: 'none', rows: '6', columns: '8' });
  expect(geometry.tile.width).toBeGreaterThanOrEqual(58);
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-gameplay.png` });
  await page.getByTestId('pause-button').click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-pause.png` });
  await page.getByTestId('pause-settings-button').click();
  await page.waitForTimeout(250);
  await expectSettingsLabelsToFit(page);
  await page.screenshot({ path: `${artifactRoot}/tablet-1024x768-settings.png` });
});

test('Android phone portrait presentation remains isolated', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Touch-capable profile only');
  await seedStageTen(page);
  await page.addInitScript(() => {
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-21-1-smoke', androidRelease: '15', sdkInt: 35, webView: 'test', physicalWidthPx: 390, physicalHeightPx: 844, windowWidthPx: 390, windowHeightPx: 844, webViewWidthPx: 390, webViewHeightPx: 844, density: 1, safeTopPx: 28, safeRightPx: 0, safeBottomPx: 24, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: 24, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openGameplay(page);
  const geometry = await gameplayGeometry(page);
  expect(geometry).toMatchObject({ profile: 'mobile', phoneHudDisplay: 'grid', rows: '8', columns: '6' });
  expect(Math.abs(geometry.root.width - 390)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.root.height - 844)).toBeLessThanOrEqual(1);
  expect(geometry.toolbar.bottom).toBeLessThanOrEqual(844);
  await page.screenshot({ path: `${artifactRoot}/android-390x844-portrait-smoke.png` });
});
