import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.beforeEach(async ({ page }, testInfo) => { test.skip(!testInfo.project.name.includes('mobile'), 'Mobile scenarios'); await disableImmersiveApis(page); });

async function startPhoneGame(page: Page, viewport: { width: number; height: number }): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
  await page.setViewportSize(viewport); await page.goto('./'); await page.getByTestId('play-button').click();
  await expect(page.locator('.tile')).toHaveCount(32); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '8'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '4');
}

for (const viewport of [{ width: 360, height: 800 }, { width: 375, height: 667 }, { width: 390, height: 844 }, { width: 430, height: 932 }]) {
  test(`portrait phone starts directly with an 8x4 board at ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
    if (viewport.width === 360) await page.route(/\/assets\/tiles\/.*\.png$/, async (route) => { await new Promise((resolve) => setTimeout(resolve, 100)); await route.continue(); });
    await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
    await page.setViewportSize(viewport); await page.goto('./'); await page.getByTestId('play-button').click();
    if (viewport.width === 360) { await expect(page.getByTestId('loading-overlay')).toBeVisible(); await expect(page.getByTestId('loading-progress')).toHaveText('100%'); }
    await expect(page.locator('.tile')).toHaveCount(32);
    const layout = await page.evaluate(() => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); const hud = document.querySelector<HTMLElement>('[data-testid="game-hud"]')!.getBoundingClientRect(); const stage = document.querySelector<HTMLElement>('[data-testid="game-stage"]')!; const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!; const stageRect = stage.getBoundingClientRect(); const shellRect = shell.getBoundingClientRect(); const stageStyle = getComputedStyle(stage);
      const types = [...document.querySelectorAll<HTMLElement>('.tile')].map((tile) => tile.dataset.tileId);
      const tile = document.querySelector<HTMLElement>('.tile')!; const image = tile.querySelector<HTMLImageElement>('img')!;
      const tileRect = tile.getBoundingClientRect(); const imageRect = image.getBoundingClientRect();
      const styles = getComputedStyle(tile); const front = getComputedStyle(tile, '::before'); const base = getComputedStyle(tile, '::after');
      const contentTop = stageRect.top + parseFloat(stageStyle.paddingTop); const contentBottom = stageRect.bottom - parseFloat(stageStyle.paddingBottom);
      return { board, hud, shell: shellRect, stage: stageRect, shellTopSpace: shellRect.top - contentTop, shellBottomSpace: contentBottom - shellRect.bottom, gap: parseFloat(getComputedStyle(document.querySelector('.board')!).columnGap), tile: tileRect, image: imageRect, background: styles.backgroundColor, backgroundImage: styles.backgroundImage, boxShadow: styles.boxShadow, frontHighlight: front.boxShadow, baseHeight: base.height, baseBackground: base.backgroundImage, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, width: innerWidth, height: innerHeight, types };
    });
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width); expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height); expect(layout.hud.bottom).toBeLessThanOrEqual(layout.board.top); expect(Math.abs(layout.shellTopSpace - layout.shellBottomSpace)).toBeLessThanOrEqual(2);
    expect(layout.gap).toBeGreaterThanOrEqual(8); expect(layout.gap).toBeLessThanOrEqual(10); expect(Math.abs(layout.tile.width - layout.tile.height)).toBeLessThanOrEqual(1); expect(layout.image.width).toBeLessThan(layout.tile.width * .9); expect(layout.image.height).toBeLessThan(layout.tile.height * .9); expect(layout.image.width).toBeGreaterThan(layout.tile.width * .7); expect(layout.background).toMatch(/^rgb\(/); expect(layout.backgroundImage).toContain('linear-gradient'); expect(layout.boxShadow).not.toBe('none'); expect(layout.frontHighlight).toContain('inset'); expect(layout.baseBackground).toContain('linear-gradient');
    expect(new Set(layout.types).size).toBe(8); expect([...new Set(layout.types)].every((type) => layout.types.filter((item) => item === type).length === 4)).toBe(true);
    if (viewport.width === 375 || viewport.width === 390) await page.screenshot({ path: testInfo.outputPath(`${viewport.width}x${viewport.height}-portrait.png`) });
    if (viewport.width === 430) { await page.getByTestId('pause-button').click(); await expect(page.getByTestId('status-overlay')).toBeVisible(); await page.screenshot({ path: testInfo.outputPath('430x932-paused.png') }); }
  });
}

test('rotation keeps the same 8x4 logical board, running timer, and stable tile nodes', async ({ page }, testInfo) => {
  await startPhoneGame(page, { width: 375, height: 667 });
  const initial = await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null)); const time = await page.getByTestId('timer').textContent();
  await page.setViewportSize({ width: 667, height: 375 }); await expect(page.locator('#app')).toHaveClass(/status-playing/); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '8'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '4');
  expect(await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null))).toEqual(initial); await page.waitForTimeout(1_100); expect(await page.getByTestId('timer').textContent()).not.toBe(time); await page.screenshot({ path: testInfo.outputPath('667x375-rotated.png') });
  await page.setViewportSize({ width: 375, height: 667 }); expect(await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null))).toEqual(initial);
});

for (const viewport of [{ width: 844, height: 390 }, { width: 932, height: 430 }]) {
  test(`small landscape recenters the existing 8x4 board at ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
    await startPhoneGame(page, { width: 390, height: 844 });
    const initial = await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null));
    await page.setViewportSize(viewport); await page.waitForTimeout(40);
    const layout = await page.evaluate(() => {
      const stage = document.querySelector<HTMLElement>('[data-testid="game-stage"]')!; const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!; const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!; const stageRect = stage.getBoundingClientRect(); const shellRect = shell.getBoundingClientRect(); const style = getComputedStyle(stage);
      const top = shellRect.top - (stageRect.top + parseFloat(style.paddingTop)); const bottom = (stageRect.bottom - parseFloat(style.paddingBottom)) - shellRect.bottom;
      return { rows: board.dataset.rows, columns: board.dataset.columns, centered: Math.abs(top - bottom), scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, width: innerWidth, height: innerHeight };
    });
    expect(await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null))).toEqual(initial); expect(layout.rows).toBe('8'); expect(layout.columns).toBe('4'); expect(layout.centered).toBeLessThanOrEqual(2); expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width); expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height);
    await page.screenshot({ path: testInfo.outputPath(`${viewport.width}x${viewport.height}-landscape.png`) });
  });
}

test('pause freezes the portrait timer and resume restores play', async ({ page }) => {
  await startPhoneGame(page, { width: 390, height: 844 }); await page.getByTestId('pause-button').click(); const frozen = await page.getByTestId('timer').textContent(); await page.waitForTimeout(1_100); await expect(page.getByTestId('timer')).toHaveText(frozen ?? '');
  await expect(page.getByTestId('restart-button')).toHaveCount(0); await page.getByTestId('resume-button').click(); await page.waitForTimeout(1_100); expect(await page.getByTestId('timer').textContent()).not.toBe(frozen); await expect(page.locator('.tile')).toHaveCount(32);
});

test('outer SVG path remains visible beyond the mobile tile grid', async ({ page }, testInfo) => {
  await startPhoneGame(page, { width: 390, height: 844 }); await page.getByTestId('hint-button').click();
  const points = await page.locator('.tile.hinted').evaluateAll((tiles) => tiles.map((tile) => ({ row: Number((tile as HTMLElement).dataset.row), col: Number((tile as HTMLElement).dataset.col) })));
  await page.evaluate((coordinates) => coordinates.forEach(({ row, col }) => document.querySelector<HTMLElement>(`[data-row="${row}"][data-col="${col}"]`)?.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))), points);
  await expect.poll(() => page.getByTestId('connection-path').locator('polyline').evaluate((line) => !line.hasAttribute('hidden'))).toBe(true); await page.screenshot({ path: testInfo.outputPath('outer-path.png') });
  const visual = await page.evaluate(() => { const layer = document.querySelector<SVGSVGElement>('[data-testid="connection-path"]')!.getBoundingClientRect(); const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); return { wider: layer.width > board.width, taller: layer.height > board.height, overflow: getComputedStyle(document.querySelector('.board-wrap')!).overflow }; });
  expect(visual).toEqual({ wider: true, taller: true, overflow: 'visible' });
});

test('mobile keeps all 32 cells and square geometry after most tile visuals are removed', async ({ page }, testInfo) => {
  await startPhoneGame(page, { width: 390, height: 844 });
  const before = await page.getByTestId('game-board').boundingBox();
  await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>('.tile')].slice(0, 26).forEach((tile) => { tile.classList.add('removed'); tile.disabled = true; tile.tabIndex = -1; tile.replaceChildren(); tile.parentElement?.classList.add('is-empty'); }));
  const after = await page.evaluate(() => { const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); const tile = document.querySelector<HTMLElement>('.tile:not(.removed)')!.getBoundingClientRect(); const removed = document.querySelector<HTMLElement>('.tile.removed')!; return { board, tile, cells: document.querySelectorAll('.tile-cell').length, active: document.querySelectorAll('.tile:not(.removed)').length, removedBackground: getComputedStyle(removed).backgroundColor, removedShadow: getComputedStyle(removed).boxShadow, removedBase: getComputedStyle(removed, '::after').display, removedFront: getComputedStyle(removed, '::before').display, removedImages: removed.querySelectorAll('img').length }; });
  expect(after.cells).toBe(32); expect(after.active).toBe(6); expect(after.board.width).toBeCloseTo(before!.width, 2); expect(after.board.height).toBeCloseTo(before!.height, 2); expect(Math.abs(after.tile.width - after.tile.height)).toBeLessThanOrEqual(2);
  expect(after.removedBackground).toBe('rgba(0, 0, 0, 0)'); expect(after.removedShadow).toBe('none'); expect(after.removedBase).toBe('none'); expect(after.removedFront).toBe('none'); expect(after.removedImages).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('390x844-late-board.png') });
});

test('mobile hint uses a visible warm-yellow highlight and clears cleanly', async ({ page }, testInfo) => {
  await startPhoneGame(page, { width: 390, height: 844 });
  const before = await page.evaluate(() => {
    const rect = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    return { width: rect.width, height: rect.height, left: rect.left, top: rect.top };
  });
  await page.getByTestId('hint-button').click();
  const hinted = page.locator('.tile.hinted');
  await expect(page.getByTestId('hint-count')).toHaveText('0+10'); await expect(hinted).toHaveCount(2);
  const visual = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>('.tile.hinted')].map((tile) => {
      const rect = tile.getBoundingClientRect(); const style = getComputedStyle(tile); const front = getComputedStyle(tile, '::before');
      return { id: tile.dataset.tileId, width: rect.width, height: rect.height, outline: style.outlineStyle, outlineWidth: style.outlineWidth, outlineColor: style.outlineColor, shadow: style.boxShadow, animation: style.animationName, animationDuration: style.animationDuration, frontBorder: front.borderColor, board: { width: board.width, height: board.height, left: board.left, top: board.top } };
    });
  });
  expect(visual).toHaveLength(2); expect(visual[0]!.id).toBe(visual[1]!.id); for (const tile of visual) { expect(Math.abs(tile.width - tile.height)).toBeLessThanOrEqual(1); expect(tile.outline).toBe('solid'); expect(tile.outlineWidth).toBe('3px'); expect(tile.outlineColor).toBe('rgb(255, 209, 102)'); expect(tile.shadow).not.toBe('none'); expect(tile.animation).toBe('hint-settle'); expect(tile.animationDuration).toBe('0.36s'); expect(tile.frontBorder).not.toBe('rgba(0, 0, 0, 0)'); expect(tile.board).toEqual(before); }
  await page.screenshot({ path: testInfo.outputPath('390x844-hint-visible.png') }); await page.screenshot({ path: testInfo.outputPath('390x844-hint.png') });
  const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
  for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).dispatchEvent('pointerup');
  await expect(page.locator('[data-testid="match-particle"]')).toHaveCount(8);
  await page.screenshot({ path: testInfo.outputPath('390x844-match-particles.png') });
  await page.waitForTimeout(50);
  const line = await page.locator('[data-testid="connection-path"] polyline').evaluate((element) => ({ animation: getComputedStyle(element).animationName, duration: getComputedStyle(element).animationDuration, hidden: element.hasAttribute('hidden') }));
  expect(line.hidden).toBe(false); expect(line.animation).toContain('path-appear'); expect(line.animation).toContain('path-fade'); expect(line.duration).toContain('0.12s'); expect(line.duration).toContain('0.08s');
  await page.screenshot({ path: testInfo.outputPath('390x844-line.png') }); await page.screenshot({ path: testInfo.outputPath('390x844-match.png') });
  await expect(page.locator('.tile.removing')).toHaveCount(2);
  await page.screenshot({ path: testInfo.outputPath('390x844-remove.png') }); await page.waitForTimeout(190);
  await expect(page.locator('.tile.removed')).toHaveCount(2); await expect(page.locator('.tile-cell')).toHaveCount(32);
  await page.screenshot({ path: testInfo.outputPath('390x844-hint-cleared.png') });
});
