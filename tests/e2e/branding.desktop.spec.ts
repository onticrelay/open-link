import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const logoPath = /\/assets\/ui\/branding\/open-link-logo-v1\.png$/;

test.beforeEach(async ({ page }) => {
  await disableImmersiveApis(page);
});

test('uses the single runtime Open-Link logo asset across branded screens', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');

  const startLogo = page.locator('.ui-start-menu__logo');
  const loadingLogo = page.locator('.ui-loading__logo');
  for (const logo of [startLogo, loadingLogo]) {
    await expect(logo).toHaveAttribute('src', logoPath);
    await expect(logo).toHaveAttribute('alt', 'Open-Link');
    await expect(logo).toHaveCSS('object-fit', 'contain');
  }

  await page.getByTestId('play-button').click();
  const hudLogo = page.locator('.ui-hud__logo');
  await expect(hudLogo).toBeVisible();
  await expect(page.getByTestId('loading-overlay')).toBeHidden();
  await expect(hudLogo).toHaveAttribute('src', logoPath);
  await expect(hudLogo).toHaveAttribute('alt', 'Open-Link');
  await expect(hudLogo).toHaveCSS('object-fit', 'contain');
  await expect(hudLogo).toHaveCSS('filter', /drop-shadow/);
  await expect(hudLogo).toHaveCSS('width', '284px');
  await expect(page.locator('.ui-hud__subtitle, .ui-hud__wordmark, .ui-hud__settings')).toHaveCount(0);
  await expect(hudLogo).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('.ui-hud__brand')).toHaveCSS('background-image', 'none');
  await expect(page.locator('.ui-hud__brand')).toHaveCSS('border-top-width', '0px');
  const spacing = await page.evaluate(() => {
    const logo = document.querySelector<HTMLElement>('.ui-hud__logo')!.getBoundingClientRect();
    const stage = document.querySelector<HTMLElement>('.ui-hud__world-stage')!.getBoundingClientRect();
    const progress = document.querySelector<HTMLElement>('.ui-hud__progress-time')!.getBoundingClientRect();
    return { stageGap: stage.left - logo.right, progressGap: progress.left - logo.right };
  });
  // The source PNG has transparent safety padding; only require its rendered box to avoid overlap.
  expect(spacing.stageGap).toBeGreaterThanOrEqual(0);
  expect(spacing.progressGap).toBeGreaterThanOrEqual(0);
  await expect.poll(() => hudLogo.evaluate((image) => {
    const logo = image as HTMLImageElement;
    return logo.complete && logo.naturalWidth > 0 && logo.naturalHeight > 0;
  })).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('hud-brand-area.png') });
});
