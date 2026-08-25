import { expect, test, type Page } from '@playwright/test';
import { startGame } from './helpers';

type Rect = { width: number; height: number; left: number; top: number; right: number; bottom: number };

async function readToolbarMetrics(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const toolbar = document.querySelector<HTMLElement>('.ui-toolbar')!;
    const rail = toolbar.querySelector<HTMLElement>('.ui-toolbar__rail')!;
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!;
    const tile = document.querySelector<HTMLElement>('.tile')!;
    const buttons = [...toolbar.querySelectorAll<HTMLElement>('.ui-action-button')];
    const toolbarRect = toolbar.getBoundingClientRect(); const railRect = rail.getBoundingClientRect(); const boardRect = board.getBoundingClientRect();
    const buttonRects = buttons.map((button) => button.getBoundingClientRect().toJSON()); const first = buttonRects[0]!; const last = buttonRects.at(-1)!;
    return {
      viewport: { width: innerWidth, height: innerHeight }, toolbar: toolbarRect.toJSON(), dock: railRect.toJSON(), board: boardRect.toJSON(), tile: tile.getBoundingClientRect().toJSON(), buttons: buttonRects,
      buttonGroupWidth: last.right! - first.left!, buttonGap: buttonRects[1]!.left! - first.right!, dockPadding: { left: first.left! - railRect.left, right: railRect.right! - last.right!, top: first.top! - railRect.top, bottom: railRect.bottom! - first.bottom! },
      toolbarToViewportBottom: innerHeight - toolbarRect.bottom, toolbarToBoardBottom: toolbarRect.top - boardRect.bottom, boardToToolbarClearance: toolbarRect.top - boardRect.bottom,
    };
  });
}

test('HUD V3 uses larger dock tokens without changing board geometry', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startGame(page);
  const metrics = await readToolbarMetrics(page);
  console.log(JSON.stringify(metrics));
  await page.screenshot({ path: testInfo.outputPath('hud-after.png') });
  await page.locator('.ui-toolbar').screenshot({ path: testInfo.outputPath('hud-after-closeup.png') });
  const buttons = metrics.buttons as Rect[]; const dock = metrics.dock as Rect; const board = metrics.board as Rect; const tile = metrics.tile as Rect; const padding = metrics.dockPadding as { left: number; right: number; top: number; bottom: number };
  expect(buttons.every((button) => button.width === 84 && button.height === 66)).toBe(true);
  expect(dock.width!).toBeGreaterThan(metrics.buttonGroupWidth as number); expect(dock.height!).toBeGreaterThanOrEqual(70);
  expect(padding.left).toBeCloseTo(padding.right, 1); expect(dock.bottom!).toBeGreaterThanOrEqual(Math.max(...buttons.map((button) => button.bottom!)));
  expect(board).toMatchObject({ width: 996.234375, height: 661.75, left: 221.875, top: 122.125 }); expect(tile).toMatchObject({ width: 76.421875, height: 76.421875 });
  expect(board.bottom).toBeLessThanOrEqual((metrics.toolbar as Rect).top); expect((metrics.toolbar as Rect).bottom).toBeLessThanOrEqual(900);
});
