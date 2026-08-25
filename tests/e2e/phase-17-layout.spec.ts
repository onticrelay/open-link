import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

const devices = [
  { name: 'pc-1920x1080', width: 1920, height: 1080 },
  { name: 'pc-1440x900', width: 1440, height: 900 },
  { name: 'ipad-1024x768', width: 1024, height: 768 },
  { name: 'iphone-844x390', width: 844, height: 390 },
  { name: 'iphone-932x430', width: 932, height: 430 },
  { name: 'android-915x412', width: 915, height: 412 },
] as const;

async function box(page: Page, testId: string) {
  return page.getByTestId(testId).boundingBox();
}

function expectInsideViewport(rect: NonNullable<Awaited<ReturnType<typeof box>>>, width: number, height: number) {
  expect(rect.x).toBeGreaterThanOrEqual(-0.5);
  expect(rect.y).toBeGreaterThanOrEqual(-0.5);
  expect(rect.x + rect.width).toBeLessThanOrEqual(width + 0.5);
  expect(rect.y + rect.height).toBeLessThanOrEqual(height + 0.5);
}

for (const device of devices) {
  test(`Phase 17 layout QA: ${device.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: device.width, height: device.height });
    await page.goto('./');

    const start = page.getByTestId('play-button');
    await expect(start).toBeVisible();
    const [startBox, continueBox, logoBox, copyrightBox, canvasBox] = await Promise.all([
      box(page, 'play-button'), box(page, 'continue-button'),
      page.locator('.ui-start-menu__logo').boundingBox(), page.locator('.ui-start-menu__copyright').boundingBox(),
      box(page, 'start-screen-canvas'),
    ]);
    for (const rect of [startBox, continueBox, logoBox, copyrightBox]) {
      expect(rect).not.toBeNull();
      expectInsideViewport(rect!, device.width, device.height);
    }
    expect(canvasBox).not.toBeNull();
    const profile = await page.locator('#app').getAttribute('data-device-profile');
    const expectedButtonRatio = profile === 'mobile' ? 420 / 108 : profile === 'tablet' ? 400 / 72 : 330 / 56;
    expect(startBox!.width / startBox!.height).toBeCloseTo(expectedButtonRatio, 1);
    expect(continueBox!.width / continueBox!.height).toBeCloseTo(startBox!.width / startBox!.height, 2);
    const expectedScale = Math.min(device.width / 1280, device.height / 720);
    expect(canvasBox!.width / 1280).toBeCloseTo(expectedScale, 2);
    const presentation = await page.getByTestId('start-screen').evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        safeArea: { top: style.getPropertyValue('--safe-area-top'), right: style.getPropertyValue('--safe-area-right'), bottom: style.getPropertyValue('--safe-area-bottom'), left: style.getPropertyValue('--safe-area-left') },
        layers: Array.from(element.children).map((child) => child.className),
      };
    });
    const video = await page.locator('.ui-start-menu__ambient-video').evaluate((element) => ({ fit: getComputedStyle(element).objectFit, position: getComputedStyle(element).objectPosition, rect: element.getBoundingClientRect().toJSON() }));
    expect(video.fit).toBe('cover'); expect(video.position).toBe('50% 50%');
    expect(video.rect.width).toBeCloseTo(device.width, 0); expect(video.rect.height).toBeCloseTo(device.height, 0);
    expect(presentation.layers).toEqual(['ui-start-menu__ui-layer', 'ui-start-menu__fx-layer']);
    await testInfo.attach('start-layout.json', { body: JSON.stringify({ viewport: device, startButton: startBox, continueButton: continueBox, logo: logoBox, copyright: copyrightBox, canvas: canvasBox, presentation }, null, 2), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath(`${device.name}-start.png`) });

    await start.click();
    await expect(page.locator('.tile').first()).toBeVisible();
    await expect(page.getByTestId('game-board')).toBeVisible();
    await expect(page.getByTestId('game-hud')).toBeVisible();
    await expect(page.getByTestId('pause-button')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${device.name}-gameplay.png`) });

    await page.getByTestId('pause-button').click();
    await expect(page.getByTestId('pause-panel')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${device.name}-pause.png`) });

    await page.getByTestId('pause-settings-button').click();
    await expect(page.getByTestId('settings-panel')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${device.name}-settings.png`) });
  });
}
