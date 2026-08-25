import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { copyFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

test.setTimeout(60_000);

const proofDir = resolve(process.cwd(), 'test-results/ambient-paintover-sunlight');

async function shot(page: Page, name: string): Promise<void> {
  await mkdir(proofDir, { recursive: true });
  await page.screenshot({ path: resolve(proofDir, name) });
}

async function assertNoLegacyAmbient(page: Page): Promise<void> {
  await expect(page.locator('.ol-ambient-reflection, .ol-ambient-dust, .ol-sunlight-atmosphere__dust, .ol-sunlight-atmosphere__sparkle')).toHaveCount(0);
  await expect(page.locator('.ol-sunlight-atmosphere__region, .ol-sunlight-atmosphere__light-probe, .ol-sunlight-atmosphere__dust-probe')).toHaveCount(0);
}

test('keeps one slow volumetric sunlight ray and no legacy ambient runtime nodes', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'chromium-desktop') await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('./');
  const ray = page.getByTestId('volumetric-sunlight');
  const main = page.getByTestId('volumetric-sunlight-main');
  await expect(ray).toHaveCount(1);
  await expect(main).toBeVisible();
  await assertNoLegacyAmbient(page);

  const runtime = await ray.evaluate((element) => {
    const root = element as HTMLElement;
    const mainBeam = root.querySelector<HTMLElement>('[data-testid="volumetric-sunlight-main"]')!;
    const style = getComputedStyle(root);
    const beamStyle = getComputedStyle(mainBeam);
    const box = root.getBoundingClientRect();
    return { box: box.toJSON(), rootAnimation: style.animationName, rootDuration: style.animationDuration, beamAnimation: beamStyle.animationName, clipPath: beamStyle.clipPath, pointerEvents: style.pointerEvents };
  });
  expect(runtime.box.width).toBeGreaterThan(0);
  expect(runtime.box.height).toBeGreaterThan(0);
  expect(runtime.rootAnimation).toBe('ol-volumetric-sunlight-drift');
  expect(runtime.rootDuration).toBe('21s');
  expect(runtime.beamAnimation).toContain('ol-volumetric-sunlight');
  expect(runtime.clipPath).toContain('polygon');
  expect(runtime.pointerEvents).toBe('none');

  if (testInfo.project.name === 'chromium-desktop') {
    await mkdir(proofDir, { recursive: true });
    await copyFile(resolve(process.cwd(), 'docs/ambient/01-sunlight.png'), resolve(proofDir, '01-paintover-reference.png'));
    await page.addStyleTag({ content: '.ol-sunlight-atmosphere__beam--main{opacity:.26!important}.ol-sunlight-atmosphere__beam--feather{opacity:.14!important}.ol-sunlight-atmosphere__beam--core{opacity:.1!important}' });
    await page.waitForTimeout(300);
    await shot(page, '02-alignment-calibration.png');
    await page.reload();
    await expect(ray).toBeVisible();
    await shot(page, '03-final-frame-a.png');
    await page.waitForTimeout(4_100);
    await shot(page, '04-final-frame-b.png');
    await page.waitForTimeout(4_100);
    await shot(page, '05-final-frame-c.png');
    // Observe a full slow cycle in the real browser, not only a static DOM state.
    await page.waitForTimeout(22_000);
  }

  if (testInfo.project.name === 'chromium-mobile') {
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(ray).toBeVisible();
    await shot(page, '06-chromium-mobile.png');
  }
  if (testInfo.project.name === 'webkit-desktop') await shot(page, '07-webkit-desktop.png');
  if (testInfo.project.name === 'webkit-mobile') {
    await page.setViewportSize({ width: 740, height: 360 });
    await expect(ray).toBeVisible();
    await shot(page, '08-webkit-mobile.png');
  }

  if (testInfo.project.name === 'chromium-desktop') {
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('game-board')).toBeVisible();
    await expect(page.getByTestId('start-screen')).toBeHidden();
    await expect(ray).toBeHidden();
    await shot(page, '10-gameplay-no-ambient.png');
    await page.getByTestId('pause-button').click();
    await page.getByTestId('pause-menu-main-menu-button').click();
    await expect(ray).toBeVisible();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await page.getByTestId('play-button').click();
      await expect(page.getByTestId('game-board')).toBeVisible();
      await page.getByTestId('pause-button').click();
      await page.getByTestId('pause-menu-main-menu-button').click();
      await expect(ray).toHaveCount(1);
    }
  }
});

test('uses a static low-opacity ray with reduced motion', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const ray = page.getByTestId('volumetric-sunlight');
  await expect(ray).toBeVisible();
  await expect(ray).toHaveCSS('animation-name', 'none');
  await expect(page.getByTestId('volumetric-sunlight-main')).toHaveCSS('animation-name', 'none');
  await assertNoLegacyAmbient(page);
  if (testInfo.project.name === 'chromium-desktop') await shot(page, '09-reduced-motion.png');
});
