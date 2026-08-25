import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const phones = [
  { name: 'iphone-844x390', width: 844, height: 390, stage10Tiles: 60, rows: 5, columns: 13 },
  { name: 'android-915x412', width: 915, height: 412, stage10Tiles: 60, rows: 5, columns: 13 },
  { name: 'iphone-932x430', width: 932, height: 430, stage10Tiles: 60, rows: 5, columns: 13 },
] as const;

const progressFor = (stage: number) => ({ schemaVersion: 2, currentStage: stage, highestStageReached: stage, totalStagesCompleted: Math.max(0, stage - 1), currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null });

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

async function openStage(page: Page, stage: number): Promise<void> {
  await page.evaluate((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), progressFor(stage));
  await page.reload(); await page.getByTestId('play-button').click(); await expect(page.locator('.tile').first()).toBeVisible();
}

function intersects(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

for (const phone of phones) {
  test(`wide seeded mobile board at ${phone.name}`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'Requires touch-first browser context');
    await page.setViewportSize(phone); await page.goto('./');
    await expect(page.getByTestId('developer-toggle')).toBeVisible(); await expect(page.getByTestId('developer-stage')).toBeHidden();
    expect((await page.getByTestId('developer-toggle').boundingBox())!.width).toBeGreaterThanOrEqual(25.5);

    await openStage(page, 3); await expect(page.locator('.tile')).toHaveCount(40);
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game-early.png`) });

    await openStage(page, 10); await expect(page.locator('.tile')).toHaveCount(phone.stage10Tiles);
    await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(phone.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(phone.columns));
    const geometry = await page.evaluate(() => {
      const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
      const tiles = [...document.querySelectorAll<HTMLElement>('.tile')].map((tile) => tile.getBoundingClientRect().toJSON());
      return { viewport: { width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight }, board: rect('[data-testid="game-board"]'), tile: tiles[0]!, occupied: { left: Math.min(...tiles.map((tile) => tile.left)), right: Math.max(...tiles.map((tile) => tile.right)), top: Math.min(...tiles.map((tile) => tile.top)), bottom: Math.max(...tiles.map((tile) => tile.bottom)) }, hud: rect('.ui-hud'), toolbar: rect('.ui-toolbar'), developer: rect('[data-testid="developer-panel"]'), scrollWidth: document.documentElement.scrollWidth };
    });
    expect(geometry.board.width).toBeGreaterThan(geometry.viewport.width * .965); expect(geometry.tile.width).toBeGreaterThanOrEqual(55);
    expect(geometry.occupied.right - geometry.occupied.left).toBeGreaterThan(geometry.viewport.width * .72);
    expect(geometry.board.left).toBeGreaterThanOrEqual(-1); expect(geometry.board.right).toBeLessThanOrEqual(geometry.viewport.width + 1);
    expect(geometry.board.top).toBeGreaterThanOrEqual(geometry.hud.bottom); expect(geometry.board.bottom).toBeLessThanOrEqual(geometry.toolbar.top + 1);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(phone.width); expect(intersects(geometry.board, geometry.developer)).toBe(false);
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-game-later.png`) });
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-developer-collapsed.png`) });

    await page.getByTestId('developer-toggle').tap(); await expect(page.getByTestId('developer-stage')).toBeVisible();
    await expect(page.getByTestId('developer-board')).toContainText(`Grid: ${phone.rows}×${phone.columns}`); await expect(page.getByTestId('developer-board')).toContainText('Layout:');
    await page.screenshot({ path: testInfo.outputPath(`${phone.name}-developer-expanded.png`) });
    await page.getByTestId('developer-toggle').tap(); await expect(page.getByTestId('developer-stage')).toBeHidden();

    const emptyCell = page.locator('.tile-cell.is-empty').first(); await expect(emptyCell).toBeVisible(); const gap = await emptyCell.boundingBox();
    await page.touchscreen.tap(gap!.x + gap!.width / 2, gap!.y + gap!.height / 2); await expect(page.locator('.tile.selected')).toHaveCount(0);
    await page.getByTestId('hint-button').tap(); const hinted = page.locator('.tile.hinted'); await expect(hinted).toHaveCount(2);
    const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
    for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).tap();
    await expect(page.locator('.tile.removed')).toHaveCount(2); await expect(page.getByTestId('score')).not.toHaveText('0');
    const shuffleBefore = await page.getByTestId('shuffle-count').textContent();
    await page.getByTestId('shuffle-button').tap(); await expect(page.getByTestId('shuffle-count')).not.toHaveText(shuffleBefore ?? '');

    await page.getByTestId('pause-button').tap(); await expect(page.getByTestId('pause-panel')).toBeVisible();
    if (phone.width === 844) await page.screenshot({ path: testInfo.outputPath(`${phone.name}-pause.png`) });
    await page.getByTestId('pause-settings-button').tap(); await expect(page.getByTestId('settings-panel')).toBeVisible();
    await page.getByTestId('settings-back-button').tap(); await page.getByTestId('resume-button').tap();
    await page.getByTestId('developer-toggle').tap(); await page.getByTestId('developer-win').click(); await expect(page.locator('#app')).toHaveClass(/status-won/);
    if (phone.width === 844) await page.screenshot({ path: testInfo.outputPath(`${phone.name}-victory.png`) });
  });
}

test('mobile stages reuse deterministic layout strategies instead of one rectangle', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires mobile profile');
  await page.setViewportSize({ width: 932, height: 430 }); await page.goto('./');
  const results: Array<{ stage: number; layout: string; mask: string; rows: number[] }> = [];
  for (const stage of [3, 4, 5, 6, 10, 11, 12, 20]) {
    await openStage(page, stage);
    results.push(await page.evaluate((currentStage) => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!; const columns = Number(board.dataset.columns);
      const occupied = [...board.querySelectorAll<HTMLElement>('.tile-cell')].map((cell) => !cell.classList.contains('is-empty'));
      const rows = Array.from({ length: Number(board.dataset.rows) }, (_, row) => occupied.slice(row * columns, (row + 1) * columns).filter(Boolean).length);
      const debug = document.querySelector<HTMLElement>('[data-testid="developer-board"]')!.textContent ?? '';
      return { stage: currentStage, layout: debug.match(/Layout: ([^\n]+)/)?.[1] ?? '', mask: occupied.map((value) => value ? '1' : '0').join(''), rows };
    }, stage));
  }
  expect(new Set(results.map((result) => result.layout)).size).toBeGreaterThan(5); expect(new Set(results.map((result) => result.mask)).size).toBeGreaterThan(5);
  expect(results.some((result) => result.mask.includes('0'))).toBe(true); expect(results.every((result) => result.rows.every((count) => count === 0 || count >= 2))).toBe(true);
  await testInfo.attach('mobile-layout-variety.json', { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
});

for (const regression of [
  { name: 'tablet-1024x768', width: 1024, height: 768, profile: 'tablet', tiles: 48, rows: 6, columns: 8 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080, profile: 'desktop', tiles: 96, rows: 8, columns: 12 },
  { name: 'desktop-1440x900', width: 1440, height: 900, profile: 'desktop', tiles: 96, rows: 8, columns: 12 },
] as const) test(`${regression.name} remains Phase 18.4-equivalent`, async ({ page }, testInfo) => {
  const touchProject = testInfo.project.name.includes('mobile'); test.skip(regression.profile === 'tablet' ? !touchProject : touchProject, 'Use matching pointer profile');
  await page.setViewportSize(regression); await page.goto('./'); await openStage(page, 10);
  await expect(page.locator('#app')).toHaveAttribute('data-device-profile', regression.profile); await expect(page.locator('.tile')).toHaveCount(regression.tiles);
  await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', String(regression.rows)); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', String(regression.columns));
  await expect(page.locator('.ui-hud__brand')).toBeVisible(); await expect(page.locator('.ui-hud__score')).toBeVisible(); await expect(page.locator('.ui-hud__best')).toBeVisible();
  await expect(page.getByTestId('developer-stage')).toBeVisible(); await page.screenshot({ path: testInfo.outputPath(`${regression.name}-game.png`) });
});
