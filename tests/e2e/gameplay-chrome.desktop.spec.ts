import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const baseline = {
  // Phase 23 desktop freeze: the rendered HUD includes the approved 81px
  // framed surface (the prior 72px assertion was from the pre-freeze chrome).
  hudHeight: 81,
  // The rendered dock contains the approved 72px logical dock plus its visual
  // control extent; its frozen DOM bounding box is 81px.
  dockHeight: 81,
  rows: '8', columns: '15', activeTiles: 96,
};

async function startStageTen(page: import('@playwright/test').Page): Promise<void> {
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile')).toHaveCount(96);
}

test('redesigned 1440px gameplay chrome preserves the board budget and exposes grouped controls', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startStageTen(page);

  const geometry = await page.evaluate(() => {
    const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON();
    const board = rect('[data-testid="game-board"]');
    const hud = rect('[data-testid="game-hud"]');
    const dock = rect('[data-testid="toolbar-root"]');
    const firstTile = rect('.tile');
    const actions = [...document.querySelectorAll<HTMLElement>('.ui-action-button')].map((button) => ({
      rect: button.getBoundingClientRect().toJSON(), icon: Boolean(button.querySelector('.ol-button__icon')), label: Boolean(button.querySelector('.ol-button__label')),
    }));
    const metrics = [...document.querySelectorAll<HTMLElement>('.ui-hud__metric')].map((metric) => metric.getBoundingClientRect().toJSON());
    const zones = ['.ui-hud__brand', '.ui-hud__world-stage', '.ui-hud__progress-time', '.ui-hud__score', '.ui-hud__best'].map((selector) => rect(selector));
    const boardElement = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    const toolbarStyle = getComputedStyle(document.querySelector<HTMLElement>('.ui-toolbar')!);
    return { hud, board, dock, firstTile, rows: boardElement.dataset.rows, columns: boardElement.dataset.columns, activeTiles: document.querySelectorAll('.tile').length, toolbarVars: { width: toolbarStyle.getPropertyValue('--ol-toolbar-button-width'), height: toolbarStyle.getPropertyValue('--ol-toolbar-button-height') }, actions, metrics, zones, theme: Boolean(document.querySelector('.ui-theme-badge')), progress: Boolean(document.querySelector('.ui-hud__progress-time .ui-progress-bar')), timer: document.querySelector('.ui-hud__progress-time .ui-progress-bar__value')?.textContent, brandLogo: document.querySelector<HTMLImageElement>('.ui-hud__logo')?.src, mascot: Boolean(document.querySelector('.ui-mascot, .ui-hud__mascot, [data-mascot-debug]')), mascotAssetRequested: performance.getEntriesByType('resource').some((entry) => entry.name.includes('/assets/mascot/')), hudToBoard: board.top - hud.bottom, boardToDock: dock.top - board.bottom };
  });
  expect(geometry.hud.height).toBe(baseline.hudHeight);
  expect(geometry.dock.height).toBe(baseline.dockHeight);
  expect(geometry).toMatchObject({ rows: baseline.rows, columns: baseline.columns, activeTiles: baseline.activeTiles });
  expect(geometry.board.width / geometry.board.height).toBeCloseTo(15 / 8, 1);
  expect(geometry.firstTile.width).toBeGreaterThanOrEqual(58);
  expect(geometry.hud.bottom).toBeLessThanOrEqual(geometry.board.top);
  expect(geometry.board.bottom).toBeLessThanOrEqual(geometry.dock.top);
  expect(geometry.hudToBoard).toBeGreaterThanOrEqual(0); expect(geometry.boardToDock).toBeGreaterThanOrEqual(0);
  expect(geometry.actions).toHaveLength(3);
  expect(geometry.actions.every(({ rect, icon, label }) => rect.width > 0 && rect.height > 0 && icon && label)).toBe(true);
  expect(geometry.actions.every(({ rect }) => rect.width === geometry.actions[0]?.rect.width && rect.height === geometry.actions[0]?.rect.height)).toBe(true);
  expect(geometry.toolbarVars).toEqual({ width: '88px', height: '63px' });
  expect(geometry.zones.every(({ width, height }) => width > 0 && height > 0)).toBe(true);
  expect(geometry.zones[1]?.width).toBeGreaterThanOrEqual(160);
  expect(geometry.zones[2]?.width).toBeGreaterThanOrEqual(340);
  expect(geometry.metrics).toHaveLength(2);
  expect(geometry.metrics[0]?.width).toBeCloseTo(geometry.metrics[1]?.width ?? 0, 1);
  expect(geometry.metrics[0]?.height).toBe(geometry.metrics[1]?.height);
  expect(geometry.theme).toBe(false); expect(geometry.progress).toBe(true); expect(geometry.timer).toMatch(/^\d:\d\d$/);
  expect(geometry.brandLogo).toContain('/assets/ui/branding/open-link-logo-v1.png'); expect(geometry.mascot).toBe(false); expect(geometry.mascotAssetRequested).toBe(false);
  await page.screenshot({ path: testInfo.outputPath('1440x900-redesigned-gameplay-chrome.png') });
  await page.locator('.ui-toolbar__buttons').screenshot({ path: testInfo.outputPath('action-buttons-closeup.png') });
});

test('captures redesigned gameplay chrome at required landscape viewports', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startStageTen(page);
  for (const viewport of [
    { name: '1920x1080', width: 1920, height: 1080 },
    { name: '1180x820', width: 1180, height: 820 },
    { name: 'tablet-1024x768', width: 1024, height: 768 },
    { name: 'mobile-landscape-844x390', width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(page.getByTestId('game-board')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-redesigned-gameplay-chrome.png`) });
  }
});
