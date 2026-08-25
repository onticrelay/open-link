import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis, startGame } from './helpers';

const artifactDir = resolve('artifacts/settings-final-polish');

async function openSettings(page: Page): Promise<void> {
  await startGame(page);
  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-settings-button').click();
  await expect(page.getByTestId('settings-panel')).toBeVisible();
  await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; });
  await page.waitForTimeout(250);
}

async function settingsMetrics(page: Page) {
  return page.getByTestId('settings-panel').evaluate((root) => {
    const rect = (selector: string) => root.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
    const title = root.querySelector<HTMLElement>('.ui-art-panel__title')!;
    const content = rect('.ui-art-panel__content');
    const rows = [...root.querySelectorAll<HTMLElement>('.ui-settings-row')].map((row) => row.getBoundingClientRect());
    const actions = rect('.ui-settings-actions');
    return {
      profile: document.querySelector('#app')?.getAttribute('data-device-profile'),
      titleFontSize: getComputedStyle(title).fontSize,
      titleLineHeight: getComputedStyle(title).lineHeight,
      contentTop: content.top,
      contentBottom: content.bottom,
      firstRowTop: rows[0]!.top,
      actionsBottom: actions.bottom,
      upperSpace: rows[0]!.top - content.top,
      lowerSpace: content.bottom - actions.bottom,
      languageToActions: actions.top - rows[2]!.bottom,
      restoreLabel: root.querySelector<HTMLButtonElement>('[data-testid="settings-default-button"]')?.innerText,
    };
  });
}

test.beforeAll(() => mkdirSync(artifactDir, { recursive: true }));

for (const viewport of [
  { width: 1920, height: 1080, file: 'desktop-1920x1080-settings.png' },
  { width: 1440, height: 900, file: 'desktop-1440x900-settings.png' },
  { width: 1366, height: 768, file: 'desktop-1366x768-settings.png' },
]) {
  test(`Desktop Settings is balanced at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await disableImmersiveApis(page);
    await page.setViewportSize(viewport);
    await openSettings(page);
    const metrics = await settingsMetrics(page);
    console.log(`${viewport.width}x${viewport.height} ${JSON.stringify(metrics)}`);

    expect(metrics.profile).toBe('desktop');
    expect(metrics.titleFontSize).toBe('40px');
    expect(metrics.firstRowTop).toBeGreaterThan(metrics.contentTop);
    expect(metrics.actionsBottom).toBeLessThan(metrics.contentBottom);
    expect(metrics.restoreLabel).toBe('RESTORE DEFAULTS');
    await page.screenshot({ path: resolve(artifactDir, viewport.file) });
  });
}

test('Tablet Settings retains the Tablet presentation at 1024x768', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await disableImmersiveApis(page);
  await openSettings(page);
  const metrics = await settingsMetrics(page);
  console.log(`tablet-1024x768 ${JSON.stringify(metrics)}`);

  expect(metrics.profile).toBe('tablet');
  expect(metrics.titleFontSize).toBe('46px');
  await page.screenshot({ path: resolve(artifactDir, 'tablet-1024x768-settings.png') });
  await context.close();
});
