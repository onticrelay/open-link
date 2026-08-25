import { expect, test, type Page } from '@playwright/test';
import { getStageDefinition } from '../../src/levels/level-config';
import type { DesktopBoardCandidate } from '../../src/ui/board-layout';
import { disableImmersiveApis } from './helpers';

const artifactRoot = 'artifacts/phase-21-3'; const seed = 5370206;
const centralEmptyStage = Array.from({ length: 80 }, (_, index) => index + 3).find((stage) => ['center-hole', 'ring', 'diamond-hollow', 'broken-ring'].includes(getStageDefinition(stage, seed).layoutTemplate)) ?? 20;

async function openStage(page: Page, candidate: DesktopBoardCandidate, stage: number): Promise<void> {
  await disableImmersiveApis(page);
  await page.addInitScript(({ stageNumber, stageSeed }) => { localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: stageNumber, highestStageReached: stageNumber, totalStagesCompleted: Math.max(0, stageNumber - 1), currentStageSeed: stageSeed, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })); localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 0, soundVolume: 0, language: 'en' })); }, { stageNumber: stage, stageSeed: seed });
  await page.goto(`./?desktop-grid=${candidate}`); await page.getByTestId('play-button').click(); await expect(page.locator('.tile img').first()).toBeVisible(); await page.getByTestId('developer-panel').evaluate((element) => { (element as HTMLElement).hidden = true; });
}

async function geometry(page: Page) { return page.evaluate(() => { const rect = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().toJSON(); const boardElement = document.querySelector<HTMLElement>('[data-testid="game-board"]')!; const hud = rect('[data-testid="game-hud"]'); const board = rect('[data-testid="game-board"]'); const toolbar = rect('.ui-toolbar'); const stage = rect('[data-testid="game-stage"]'); return { profile: document.querySelector<HTMLElement>('#app')!.dataset.deviceProfile, rows: boardElement.dataset.rows, columns: boardElement.dataset.columns, activeTiles: document.querySelectorAll('.tile').length, cells: document.querySelectorAll('.tile-cell').length, hud, board, tile: rect('.tile'), toolbar, stage, horizontalUtilization: board.width / stage.width, verticalUtilization: board.height / stage.height, hudGap: board.top - hud.bottom, toolbarGap: toolbar.top - board.bottom, phoneHudDisplay: getComputedStyle(document.querySelector<HTMLElement>('.ui-hud__phone')!).display }; }); }

for (const candidate of ['8x14', '8x15'] as const) {
  for (const viewport of [{ name: '1920x1080', width: 1920, height: 1080 }, { name: '1440x900', width: 1440, height: 900 }, { name: '1366x768', width: 1366, height: 768 }] as const) test(`${candidate} at ${viewport.name} preserves Desktop geometry and 96 active tiles`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only'); await page.setViewportSize(viewport); await openStage(page, candidate, 10); const rendered = await geometry(page); console.log(`PHASE21_3_GEOMETRY ${candidate} ${viewport.name} ${JSON.stringify(rendered)}`); expect(rendered).toMatchObject({ profile: 'desktop', rows: '8', columns: candidate === '8x14' ? '14' : '15', activeTiles: 96, cells: candidate === '8x14' ? 112 : 120, phoneHudDisplay: 'none' }); expect(Math.abs(rendered.hud.top)).toBeLessThanOrEqual(1); expect(rendered.tile.width).toBeGreaterThanOrEqual(58); expect(rendered.board.bottom).toBeLessThanOrEqual(rendered.toolbar.top); await page.screenshot({ path: `${artifactRoot}/${candidate}/desktop-${viewport.name}-representative.png` });
  });
  for (const state of [{ name: 'dense', stage: 10 }, { name: 'sparse', stage: 1 }, { name: 'irregular', stage: 14 }, { name: 'central-empty', stage: centralEmptyStage }] as const) test(`${candidate} keeps the 1920x1080 grid stable for ${state.name}`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only'); await page.setViewportSize({ width: 1920, height: 1080 }); await openStage(page, candidate, state.stage); const rendered = await geometry(page); expect(rendered.cells).toBe(candidate === '8x14' ? 112 : 120); expect(rendered.board.width).toBeGreaterThan(1200); await page.screenshot({ path: `${artifactRoot}/${candidate}/desktop-1920x1080-${state.name}.png` });
  });
  for (const viewport of [{ name: '1440x900', width: 1440, height: 900 }, { name: '1366x768', width: 1366, height: 768 }] as const) test(`${candidate} keeps ${viewport.name} irregular geometry stable`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('desktop'), 'Desktop pointer profile only'); await page.setViewportSize(viewport); await openStage(page, candidate, 14); await page.screenshot({ path: `${artifactRoot}/${candidate}/desktop-${viewport.name}-irregular.png` });
  });
}

test('comparison selector remains Desktop-only', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Touch profile only'); await page.setViewportSize({ width: 1024, height: 768 }); await openStage(page, '8x15', 10); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '6'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '8'); await page.setViewportSize({ width: 390, height: 844 }); await page.reload(); await page.getByTestId('play-button').click(); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '8'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '6');
});
