import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const progress = { schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };
test.beforeEach(async ({ page }) => disableImmersiveApis(page));

test('725x338 derives a wide phone grid instead of the 4x8 fallback', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires touch-first profile');
  await page.setViewportSize({ width: 725, height: 338 }); await page.goto('./');
  await page.evaluate((value) => localStorage.setItem('open-link.progress', JSON.stringify(value)), progress); await page.reload(); await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', 'mobile');
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '4'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '11');
  await expect(page.locator('.tile')).toHaveCount(40);
  const geometry = await page.evaluate(() => { const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON(); const tiles = [...document.querySelectorAll<HTMLElement>('.tile:not(.removed)')].map((tile) => tile.getBoundingClientRect().toJSON()); const safe = rect('.game-stage'); const board = rect('[data-testid="game-board"]'); return { safe, board, tile: tiles[0]!, tileMax: getComputedStyle(document.querySelector<HTMLElement>('.game')!).getPropertyValue('--tile-size-max'), tileClient: document.querySelector<HTMLElement>('.tile')!.clientWidth, left: Math.min(...tiles.map((tile) => tile.left)), right: Math.max(...tiles.map((tile) => tile.right)) }; });
  console.log(`[phase-18-10] 725x338 ${JSON.stringify(geometry)}`);
  expect(geometry.board.width / geometry.safe.width).toBeGreaterThanOrEqual(.9);
  expect((geometry.right - geometry.left) / geometry.safe.width).toBeGreaterThanOrEqual(.9);
  expect(geometry.tile.width).toBeGreaterThanOrEqual(55);
  await page.screenshot({ path: testInfo.outputPath('android-725x338-game.png') });
  await page.getByTestId('developer-toggle').click(); await expect(page.getByTestId('developer-board')).toContainText('Grid: 4×11'); await expect(page.getByTestId('developer-board')).toContainText(/Board: 6\d{2}×/); await expect(page.getByTestId('developer-board')).toContainText(/Tile: 5[5-9]px \/ 5[5-9]\.\dpx/);
});

for (const phone of [{ name: 'iphone-844x390', width: 844, height: 390 }, { name: 'iphone-932x430', width: 932, height: 430 }] as const) test(`physical background is full bleed at ${phone.name}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires mobile profile');
  await page.setViewportSize(phone); await page.goto('./');
  const start = await page.evaluate(() => { const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON(); return { physical: rect('[data-testid="physical-background-layer"]'), root: rect('[data-testid="start-background-root"]'), fallback: rect('.ui-start-menu__background-fallback'), video: rect('.ui-start-menu__ambient-video'), fit: getComputedStyle(document.querySelector('.ui-start-menu__ambient-video')!).objectFit }; });
  for (const bounds of [start.physical, start.root, start.fallback, start.video]) { expect(Math.abs(bounds.left)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.top)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.width - phone.width)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.height - phone.height)).toBeLessThanOrEqual(1); }
  expect(start.fit).toBe('cover');
  await page.evaluate((value) => localStorage.setItem('open-link.progress', JSON.stringify(value)), progress); await page.reload(); await page.getByTestId('play-button').click();
  const game = await page.evaluate(() => { const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON(); const image = document.querySelector<HTMLElement>('.world-background__image--base')!; return { root: rect('[data-testid="world-background-root"]'), world: rect('.world-background'), image: rect('.world-background__image--base'), size: getComputedStyle(image).backgroundSize }; });
  for (const bounds of [game.root, game.world]) { expect(Math.abs(bounds.left)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.top)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.width - phone.width)).toBeLessThanOrEqual(1); expect(Math.abs(bounds.height - phone.height)).toBeLessThanOrEqual(1); }
  expect(game.image.width).toBeGreaterThanOrEqual(phone.width); expect(game.image.height).toBeGreaterThanOrEqual(phone.height); expect(game.size).toBe('cover');
  await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game-background.png`) });
});

for (const locked of [{ width: 1024, height: 768, profile: 'tablet', rows: 6, columns: 8, tiles: 48 }, { width: 1920, height: 1080, profile: 'desktop', rows: 8, columns: 12, tiles: 96 }] as const) test(`${locked.profile} geometry remains locked`, async ({ page }, testInfo) => {
  const mobileProject = testInfo.project.name.includes('mobile'); test.skip(locked.profile === 'tablet' ? !mobileProject : mobileProject, 'Use matching pointer profile');
  await page.setViewportSize(locked); await page.goto('./'); await page.evaluate((value) => localStorage.setItem('open-link.progress', JSON.stringify(value)), progress); await page.reload(); await page.getByTestId('play-button').click();
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', locked.profile); await expect(page.locator('.tile')).toHaveCount(locked.tiles); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(locked.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(locked.columns));
});
