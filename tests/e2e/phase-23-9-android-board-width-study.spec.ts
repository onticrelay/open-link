import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

async function playAndroidPortrait(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await disableImmersiveApis(page);
  await page.addInitScript(() => {
    const density = 2.625;
    const payload = JSON.stringify({ runtime: 'android-app', buildId: 'phase-23-9', sdkInt: 35, density, physicalWidthPx: 1080, physicalHeightPx: 2400, windowWidthPx: 1080, windowHeightPx: 2400, webViewWidthPx: 1080, webViewHeightPx: 2400, safeTopPx: 0, safeRightPx: 0, safeBottomPx: 0, safeLeftPx: 0, gestureTopPx: 0, gestureRightPx: 0, gestureBottomPx: 0, gestureLeftPx: 0, systemBarsVisible: false, immersive: true });
    Object.defineProperty(window, 'OpenLinkAndroid', { configurable: true, value: { getRuntimeMetrics: () => payload, requestImmersive: () => undefined, finishApp: () => undefined } });
  });
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile').first()).toBeVisible();
}

test('Candidate C is the default Android portrait production board without study controls', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('phase-23-9-mobile'));
  const measured = new Map<number, { tile: number; board: number; hud: number; rows: number; columns: number; overflow: number }>();
  for (const [width, height] of [[360, 720], [412, 915], [448, 997]] as const) {
    await playAndroidPortrait(page, width, height);
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
      return { tile: rect('.tile').width, board: rect('[data-testid="game-board"]').width, hud: rect('[data-testid="game-hud"]').width, rows: Number(board.dataset.rows), columns: Number(board.dataset.columns), overflow: document.documentElement.scrollWidth - innerWidth };
    });
    expect(geometry.overflow).toBeLessThanOrEqual(0);
    expect(geometry.rows).toBe(height >= 800 ? 10 : 9);
    expect(geometry.columns).toBe(5);
    expect(geometry.board).toBeGreaterThan(0);
    await expect(page.getByTestId('developer-tile-study')).toHaveCount(0);
    measured.set(width, geometry);
  }
  expect(measured.get(412)!.tile).toBeGreaterThanOrEqual(62);
  expect(measured.get(448)!.tile).toBeGreaterThan(measured.get(412)!.tile);
});
