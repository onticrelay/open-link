import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const artifacts = 'artifacts/phase-23-2-android-settings-responsive-scale';
const phones = [
  { name: '360x720', width: 360, height: 720, top: 24, bottom: 24 },
  { name: '360x800', width: 360, height: 800, top: 24, bottom: 24 },
  { name: '375x812', width: 375, height: 812, top: 24, bottom: 24 },
  { name: '390x844', width: 390, height: 844, top: 28, bottom: 24 },
  { name: '412x915', width: 412, height: 915, top: 28, bottom: 28 },
  { name: '432x960', width: 432, height: 960, top: 32, bottom: 28 },
] as const;
type Locale = 'en' | 'zh-CN';
type OverlayState = 'pause' | 'settings' | 'failure' | 'victory';

async function openAndroid(page: Page, phone: typeof phones[number], locale: Locale = 'en') {
  await page.setViewportSize(phone);
  await disableImmersiveApis(page);
  await page.addInitScript(({ metrics, language }) => {
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language }));
    localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 4, highestStageReached: 4, totalStagesCompleted: 3, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-23', sdkInt: 35, density: 3, physicalWidthPx: metrics.width * 3, physicalHeightPx: metrics.height * 3, windowWidthPx: metrics.width * 3, windowHeightPx: metrics.height * 3, webViewWidthPx: metrics.width * 3, webViewHeightPx: metrics.height * 3, safeTopPx: metrics.top * 3, safeRightPx: 0, safeBottomPx: metrics.bottom * 3, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: metrics.bottom * 3, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  }, { metrics: phone, language: locale });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile').first()).toBeVisible();
}

async function showState(page: Page, state: OverlayState) {
  if (state === 'pause' || state === 'settings') {
    await page.getByTestId('pause-button').click();
    await expect(page.getByTestId('pause-panel')).toBeVisible();
    if (state === 'settings') {
      await page.getByTestId('pause-settings-button').click();
      await expect(page.getByTestId('settings-panel')).toBeVisible();
    }
  } else {
    await page.getByTestId(state === 'victory' ? 'developer-win' : 'developer-lose').evaluate((button: HTMLButtonElement) => button.click());
    await expect(page.locator(state === 'victory' ? '#app.status-won .result-dialog' : '#app.status-lost .result-dialog')).toBeVisible();
  }
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.waitForTimeout(state === 'victory' ? 1000 : 300);
}

const geometry = (page: Page, panelSelector: string) => page.evaluate((selector) => {
  const panel = document.querySelector<HTMLElement>(selector)!;
  const rect = panel.getBoundingClientRect();
  const visible = [...panel.querySelectorAll<HTMLElement>('button:not([hidden]), input, select, h2, .result-score, .result-stars, .result-evaluation')]
    .filter((node) => getComputedStyle(node).display !== 'none')
    .map((node) => { const box = node.getBoundingClientRect(); return { className: node.className, left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height }; });
  return { panel: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }, visible, viewport: { width: innerWidth, height: innerHeight }, overflow: document.documentElement.scrollWidth - innerWidth };
}, panelSelector);

function expectContained(data: Awaited<ReturnType<typeof geometry>>) {
  expect(data.overflow).toBeLessThanOrEqual(0);
  expect(data.panel.left).toBeGreaterThanOrEqual(0);
  expect(data.panel.top).toBeGreaterThanOrEqual(0);
  expect(data.panel.right).toBeLessThanOrEqual(data.viewport.width);
  expect(data.panel.bottom).toBeLessThanOrEqual(data.viewport.height);
  for (const item of data.visible) {
    expect(item.left).toBeGreaterThanOrEqual(data.panel.left - .5);
    expect(item.right).toBeLessThanOrEqual(data.panel.right + .5);
    expect(item.top).toBeGreaterThanOrEqual(data.panel.top - .5);
    expect(item.bottom).toBeLessThanOrEqual(data.panel.bottom + .5);
  }
}

test.beforeAll(() => mkdirSync(artifacts, { recursive: true }));

for (const locale of ['en', 'zh-CN'] as const) {
  for (const state of ['pause', 'settings', 'failure', 'victory'] as const) {
    test(`360x720 ${state} ${locale} is contained and follows its system`, async ({ page }, testInfo) => {
      test.skip(!testInfo.project.name.includes('mobile'));
      await openAndroid(page, phones[0], locale);
      await showState(page, state);
      const selector = state === 'pause' ? '[data-testid="pause-panel"]' : state === 'settings' ? '[data-testid="settings-panel"]' : '.result-dialog';
      const data = await geometry(page, selector);
      expectContained(data);
      for (const item of data.visible.filter((item) => /button/.test(item.className))) expect(item.height).toBeGreaterThanOrEqual(48);
      if (state === 'settings') {
        await expect(page.getByTestId('settings-music')).toBeVisible();
        await expect(page.getByTestId('settings-sound')).toBeVisible();
        await expect(page.getByTestId('settings-language')).toBeVisible();
        const actions = await page.locator('.ui-settings-actions').boundingBox();
        expect(actions!.y + actions!.height).toBeLessThan(data.panel.bottom - 22);
        const scale = await page.evaluate(() => {
          const slider = document.querySelector<HTMLInputElement>('[data-testid=settings-music]')!;
          const selector = document.querySelector<HTMLSelectElement>('[data-testid=settings-language]')!;
          const action = document.querySelector<HTMLButtonElement>('[data-testid=settings-default-button]')!;
          const styles = getComputedStyle(document.querySelector<HTMLElement>('.ui-art-panel--settings')!);
          return { sliderHit: slider.getBoundingClientRect().height, selectorHit: selector.getBoundingClientRect().height, actionHit: action.getBoundingClientRect().height, track: styles.getPropertyValue('--settings-track-height'), thumb: styles.getPropertyValue('--settings-thumb-size'), selectorFace: styles.getPropertyValue('--settings-selector-face'), actionFace: styles.getPropertyValue('--settings-action-face') };
        });
        expect(scale.sliderHit).toBeGreaterThanOrEqual(48);
        expect(scale.selectorHit).toBeGreaterThanOrEqual(48);
        expect(scale.actionHit).toBeGreaterThanOrEqual(48);
        console.log(`PHASE232_SCALE ${JSON.stringify(scale)}`);
      }
      if (state === 'failure' || state === 'victory') {
        const title = data.visible.find((item) => String(item.className).includes('result-banner-title'))!;
        const banner = await page.locator('.result-dialog__banner').boundingBox();
        const actions = await page.getByTestId('result-dialog-actions').boundingBox();
        expect(title.left).toBeGreaterThanOrEqual(banner!.x);
        expect(title.right).toBeLessThanOrEqual(banner!.x + banner!.width);
        expect(title.top).toBeGreaterThanOrEqual(banner!.y);
        expect(title.bottom).toBeLessThanOrEqual(banner!.y + banner!.height);
        await expect(page.locator('.result-title')).toBeHidden();
        if (state === 'victory') await expect(page.getByTestId('result-banner-title')).toHaveText(locale === 'en' ? 'VICTORY!' : '胜利！');
        expect(actions!.y + actions!.height).toBeLessThan(data.panel.bottom - 20);
      }
      const filename = state === 'pause' && locale === 'en' ? '360x720-pause-en-reference.png' : `360x720-${state}-${locale === 'en' ? 'en' : 'zh-cn'}.png`;
      await page.screenshot({ path: `${artifacts}/${filename}` });
    });
  }
}

test('360x720 frozen gameplay baseline', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'));
  await openAndroid(page, phones[0]);
  const frozen = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('.board')!.getBoundingClientRect();
    const tile = document.querySelector<HTMLElement>('.tile')!.getBoundingClientRect();
    const hud = document.querySelector<HTMLElement>('.ui-hud')!.getBoundingClientRect();
    const toolbar = document.querySelector<HTMLElement>('.ui-toolbar')!.getBoundingClientRect();
    return { board: { x: board.x, y: board.y, width: board.width, height: board.height }, tile: { width: tile.width, height: tile.height }, hud: { x: hud.x, y: hud.y, width: hud.width, height: hud.height }, toolbar: { x: toolbar.x, y: toolbar.y, width: toolbar.width, height: toolbar.height }, rows: document.querySelector<HTMLElement>('.board')!.dataset.rows, columns: document.querySelector<HTMLElement>('.board')!.dataset.columns, tiles: document.querySelectorAll('.tile').length };
  });
  expect(frozen).toMatchObject({ rows: '8', columns: '6', tiles: 48 });
  expect(frozen.tile.width).toBeGreaterThanOrEqual(48);
  console.log(`PHASE23_GAMEPLAY ${JSON.stringify(frozen)}`);
  await page.screenshot({ path: `${artifacts}/360x720-gameplay-baseline.png` });
});

for (const phone of phones.slice(1)) {
  for (const state of ['pause', 'settings', 'failure', 'victory'] as const) {
    test(`${phone.name} ${state} responsive containment`, async ({ page }, testInfo) => {
      test.skip(!testInfo.project.name.includes('mobile'));
      await openAndroid(page, phone);
      await showState(page, state);
      const selector = state === 'pause' ? '[data-testid="pause-panel"]' : state === 'settings' ? '[data-testid="settings-panel"]' : '.result-dialog';
      expectContained(await geometry(page, selector));
    });
  }
}

test('Desktop overlay isolation evidence', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('desktop'));
  await disableImmersiveApis(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await page.screenshot({ path: `${artifacts}/desktop-gameplay.png` });
  await page.getByTestId('pause-button').click(); await page.screenshot({ path: `${artifacts}/desktop-pause.png` });
  await page.getByTestId('pause-settings-button').click(); await page.screenshot({ path: `${artifacts}/desktop-settings.png` });
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await page.waitForTimeout(900); await page.screenshot({ path: `${artifacts}/desktop-victory.png` });
  await page.getByTestId('menu-return-button').click(); await page.getByTestId('play-button').click();
  await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await page.screenshot({ path: `${artifacts}/desktop-failure.png` });
});

test('Tablet overlay isolation evidence', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('tablet'));
  await disableImmersiveApis(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('./');
  await page.getByTestId('developer-panel').evaluate((node) => { (node as HTMLElement).hidden = true; });
  await page.getByTestId('play-button').click();
  await page.screenshot({ path: `${artifacts}/tablet-gameplay.png` });
  await page.getByTestId('pause-button').click(); await page.screenshot({ path: `${artifacts}/tablet-pause.png` });
  await page.getByTestId('pause-settings-button').click(); await page.screenshot({ path: `${artifacts}/tablet-settings.png` });
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click()); await page.waitForTimeout(900); await page.screenshot({ path: `${artifacts}/tablet-victory.png` });
  await page.getByTestId('menu-return-button').click(); await page.getByTestId('play-button').click();
  await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click()); await page.screenshot({ path: `${artifacts}/tablet-failure.png` });
});
