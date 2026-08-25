import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const progress = { schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };
test.beforeEach(async ({ page }) => disableImmersiveApis(page));

async function startStage(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height }); await page.goto('./');
  await page.evaluate((value) => localStorage.setItem('open-link.progress', JSON.stringify(value)), progress);
  await page.reload(); await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveClass(/status-playing/);
}

for (const phone of [
  { name: 'android-725x338', width: 725, height: 338, rows: 4, columns: 11 },
  { name: 'iphone-844x390', width: 844, height: 390, rows: 5, columns: 14 },
  { name: 'android-915x412', width: 915, height: 412, rows: 5, columns: 14 },
  { name: 'iphone-932x430', width: 932, height: 430, rows: 5, columns: 13 },
] as const) test(`mobile fullscreen presentation at ${phone.name}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires touch-first browser profile');
  await page.setViewportSize(phone); await page.goto('./');
  const initialBackground = (await page.getByTestId('physical-background-layer').boundingBox())!;
  expect(initialBackground.x).toBeCloseTo(0, 0); expect(initialBackground.y).toBeCloseTo(0, 0);
  expect(initialBackground.width).toBeCloseTo(phone.width, 0); expect(initialBackground.height).toBeCloseTo(phone.height, 0);
  for (const control of ['play-button', 'continue-button', 'menu-settings-button', 'exit-button']) {
    const bounds = (await page.getByTestId(control).boundingBox())!;
    expect(bounds.height).toBeGreaterThanOrEqual(44); expect(bounds.y).toBeGreaterThanOrEqual(0); expect(bounds.y + bounds.height).toBeLessThanOrEqual(phone.height);
  }
  await startStage(page, phone.width, phone.height);
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'mobile');
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(phone.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(phone.columns));
  const geometry = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
    const tiles = [...document.querySelectorAll<HTMLElement>('.tile:not(.removed):not(.removing)')].map((tile) => tile.getBoundingClientRect().toJSON());
    const safe = rect('[data-testid="game-scale-wrapper"]'); const background = rect('[data-testid="physical-background-layer"]'); const stage = rect('[data-testid="virtual-game-stage"]');
    const left = Math.min(...tiles.map((tile) => tile.left)); const right = Math.max(...tiles.map((tile) => tile.right));
    return { safe, background, stage, tile: tiles[0]!, left, right, scale: getComputedStyle(document.querySelector('.app-shell')!).getPropertyValue('--virtual-stage-scale').trim(), pageWidth: document.documentElement.scrollWidth };
  });
  expect(geometry.scale).toBe('1');
  expect(geometry.stage.width).toBeCloseTo(geometry.safe.width, 0); expect(geometry.stage.height).toBeCloseTo(geometry.safe.height, 0);
  expect((geometry.right - geometry.left) / geometry.safe.width).toBeGreaterThanOrEqual(.9);
  expect(geometry.tile.width).toBeGreaterThanOrEqual(54); expect(geometry.tile.width).toBeLessThanOrEqual(75);
  expect(geometry.background.width).toBeCloseTo(phone.width, 0); expect(geometry.background.height).toBeCloseTo(phone.height, 0); expect(geometry.pageWidth).toBeLessThanOrEqual(phone.width);
  await expect(page.locator('.ui-hud__brand')).toBeHidden(); await expect(page.locator('.ui-hud__score')).toBeHidden(); await expect(page.locator('.ui-hud__best')).toBeHidden();
  await expect(page.getByTestId('developer-panel')).not.toHaveAttribute('data-expanded');
  await expect(page.getByTestId('pause-button')).toBeVisible(); await expect(page.getByTestId('shuffle-button')).toBeVisible(); await expect(page.getByTestId('hint-button')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game.png`) });
});

for (const locked of [
  { name: 'tablet', width: 1024, height: 768, profile: 'tablet', rows: 6, columns: 8, tiles: 48 },
  { name: 'desktop', width: 1920, height: 1080, profile: 'desktop', rows: 8, columns: 12, tiles: 96 },
] as const) test(`${locked.name} keeps its virtual-stage presentation`, async ({ page }, testInfo) => {
  const mobileProject = testInfo.project.name.includes('mobile'); test.skip(locked.profile === 'tablet' ? !mobileProject : mobileProject, 'Use matching pointer profile');
  await startStage(page, locked.width, locked.height);
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', locked.profile);
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(locked.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(locked.columns)); await expect(page.locator('.tile')).toHaveCount(locked.tiles);
  expect(await page.getByTestId('virtual-game-stage').evaluate((element) => getComputedStyle(element).transform)).not.toBe('none');
});
