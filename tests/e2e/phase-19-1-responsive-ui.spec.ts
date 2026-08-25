import { expect, test, type Locator, type Page } from '@playwright/test';
import { disableImmersiveApis, startGame } from './helpers';

const artifactRoot = 'artifacts/phase-19-1';
const samples = [
  [640, 320], [680, 320], [720, 320], [725, 338], [760, 340], [800, 360],
  [820, 370], [844, 390], [875, 390], [900, 400], [915, 412], [932, 430],
  [960, 432], [980, 440], [1000, 450], [1040, 460],
] as const;

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

async function assertInside(locator: Locator, width: number, height: number): Promise<void> {
  await locator.evaluate(async (element) => Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined))));
  const rect = await locator.boundingBox();
  expect(rect).not.toBeNull();
  expect(rect!.x).toBeGreaterThanOrEqual(-1);
  expect(rect!.y).toBeGreaterThanOrEqual(-1);
  expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(height + 1);
}

async function assertButtons(page: Page, root: Locator): Promise<void> {
  for (const button of await root.locator('button:visible').all()) {
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    const text = await button.locator('.ol-button__label').textContent().catch(() => '');
    const clipped = await button.evaluate((element) => {
      const label = element.querySelector<HTMLElement>('.ol-button__label');
      return element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1 || Boolean(label && label.scrollWidth > label.clientWidth + 1);
    });
    expect(clipped, `button text clipped: ${text}`).toBe(false);
  }
}

async function startAt(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await startGame(page);
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'mobile');
}

test('continuous Android landscape viewport sweep has no overflow and bounded overlays', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  test.skip(!testInfo.project.name.includes('mobile'), 'touch-first profile only');
  for (const [width, height] of samples) {
    await startAt(page, width, height);
    await expect(page.getByTestId('developer-panel')).not.toHaveAttribute('data-expanded');
    await assertInside(page.getByTestId('game-board'), width, height);
    await assertInside(page.locator('.ui-hud'), width, height);
    await assertInside(page.locator('.ui-toolbar'), width, height);
    const geometry = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, innerWidth, innerHeight, scale: getComputedStyle(document.querySelector('.app-shell')!).getPropertyValue('--virtual-stage-scale').trim(), overflow: getComputedStyle(document.querySelector('.virtual-game-stage')!).overflow }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(width);
    expect(geometry.scrollHeight).toBeLessThanOrEqual(height);
    expect(geometry.scale).toBe('1');
    expect(geometry.overflow).toBe('clip');
    for (const control of ['pause-button', 'shuffle-button', 'hint-button']) expect((await page.getByTestId(control).boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await page.getByTestId('pause-button').click();
    await assertInside(page.getByTestId('pause-panel'), width, height);
    await assertButtons(page, page.getByTestId('pause-panel'));
    await page.getByTestId('pause-settings-button').click();
    await assertInside(page.getByTestId('settings-panel'), width, height);
    await assertButtons(page, page.getByTestId('settings-panel'));
    for (const control of ['settings-music', 'settings-sound', 'settings-language']) expect((await page.getByTestId(control).boundingBox())!.height, `${control} hit height at ${width}x${height}`).toBeGreaterThanOrEqual(44);
  }
});

for (const [width, height] of [[725, 338], [915, 412], [932, 430]] as const) test(`evidence ${width}x${height}`, async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'one canonical screenshot set');
  await startAt(page, width, height);
  await page.screenshot({ path: `${artifactRoot}/${width}x${height}-gameplay.png` });
  await page.getByTestId('pause-button').click();
  await assertInside(page.getByTestId('pause-panel'), width, height);
  await page.screenshot({ path: `${artifactRoot}/${width}x${height}-pause.png` });
  await page.getByTestId('pause-settings-button').click();
  await assertInside(page.getByTestId('settings-panel'), width, height);
  await page.screenshot({ path: `${artifactRoot}/${width}x${height}-settings.png` });
  if (width !== 725) return;
  await page.getByTestId('settings-back-button').click(); await page.getByTestId('resume-button').click();
  await page.getByTestId('developer-win').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator('#app')).toHaveClass(/status-won/);
  await assertInside(page.locator('.result-dialog'), width, height);
  await page.screenshot({ path: `${artifactRoot}/${width}x${height}-victory.png` });
  await page.getByTestId('next-level-button').click(); await expect(page.locator('#app')).toHaveClass(/status-playing/);
  await page.getByTestId('developer-lose').evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator('#app')).toHaveClass(/status-lost/);
  await assertInside(page.locator('.result-dialog'), width, height);
  await page.screenshot({ path: `${artifactRoot}/${width}x${height}-failure.png` });
});

for (const profile of [{ name: 'desktop', width: 1920, height: 1080 }, { name: 'tablet', width: 1024, height: 768 }] as const) test(`${profile.name} regression evidence`, async ({ page }, testInfo) => {
  const matching = profile.name === 'tablet' ? testInfo.project.name === 'chromium-mobile' : testInfo.project.name === 'chromium-desktop';
  test.skip(!matching, 'matching pointer profile only');
  await page.setViewportSize(profile); await startGame(page);
  await page.screenshot({ path: `${artifactRoot}/${profile.name}-gameplay.png` });
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click();
  await page.screenshot({ path: `${artifactRoot}/${profile.name}-settings.png` });
});
