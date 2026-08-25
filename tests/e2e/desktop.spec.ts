import { expect, test, type Page } from '@playwright/test';
import { disableImmersiveApis, triggerLegalMatch } from './helpers';

test.beforeEach(async ({ page }, testInfo) => { test.skip(testInfo.project.name.includes('mobile'), 'Desktop scenarios'); await disableImmersiveApis(page); });

async function startDesktopGame(page: Page, viewport = { width: 1280, height: 800 }): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
  await page.setViewportSize(viewport); await page.goto('./'); await page.getByTestId('play-button').click();
  await expect(page.locator('.tile')).toHaveCount(96); await expect(page.getByTestId('game-board')).toHaveAttribute('data-rows', '8'); await expect(page.getByTestId('game-board')).toHaveAttribute('data-columns', '15');
}

for (const viewport of [{ width: 1024, height: 768 }, { width: 1180, height: 820 }, { width: 1280, height: 800 }, { width: 1366, height: 1024 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`desktop frozen 8x15 board is centered in its game stage at ${viewport.width}x${viewport.height}`, async ({ page }, testInfo) => {
    await startDesktopGame(page, viewport); await expect(page).toHaveTitle('Open-Link');
    const layout = await page.evaluate(() => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); const hud = document.querySelector<HTMLElement>('[data-testid="game-hud"]')!.getBoundingClientRect(); const toolbar = document.querySelector<HTMLElement>('[data-testid="toolbar-root"]')!.getBoundingClientRect(); const stage = document.querySelector<HTMLElement>('[data-testid="game-stage"]')!; const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!; const stageRect = stage.getBoundingClientRect(); const shellRect = shell.getBoundingClientRect(); const stageStyle = getComputedStyle(stage);
      const types = [...document.querySelectorAll<HTMLElement>('.tile')].map((tile) => tile.dataset.tileId);
      const tile = document.querySelector<HTMLElement>('.tile')!; const image = tile.querySelector<HTMLImageElement>('img')!;
      const tileRect = tile.getBoundingClientRect(); const imageRect = image.getBoundingClientRect(); const styles = getComputedStyle(tile); const front = getComputedStyle(tile, '::before'); const base = getComputedStyle(tile, '::after');
      const content = { left: stageRect.left + parseFloat(stageStyle.paddingLeft), right: stageRect.right - parseFloat(stageStyle.paddingRight), top: stageRect.top + parseFloat(stageStyle.paddingTop), bottom: stageRect.bottom - parseFloat(stageStyle.paddingBottom) };
      return { board, hud, toolbar, stage: stageRect, shell: shellRect, content, shellTopSpace: shellRect.top - content.top, shellBottomSpace: content.bottom - shellRect.bottom, shellLeftSpace: shellRect.left - content.left, shellRightSpace: content.right - shellRect.right, hudToBoard: board.top - hud.bottom, gutter: { left: board.left - shellRect.left, right: shellRect.right - board.right, top: board.top - shellRect.top, bottom: shellRect.bottom - board.bottom }, gap: parseFloat(getComputedStyle(document.querySelector('.board')!).columnGap), tile: tileRect, image: imageRect, background: styles.backgroundColor, backgroundImage: styles.backgroundImage, boxShadow: styles.boxShadow, frontBackground: front.backgroundImage, frontHighlight: front.boxShadow, frontBorder: front.borderColor, baseHeight: base.height, baseBackground: base.backgroundImage, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight, width: innerWidth, height: innerHeight, types, sides: document.querySelectorAll('.stats, aside.controls').length };
    });
    expect(layout.board.width / layout.board.height).toBeCloseTo(15 / 8, 1); expect(layout.hud.bottom).toBeLessThanOrEqual(layout.board.top); expect(layout.board.bottom).toBeLessThanOrEqual(layout.toolbar.top); expect(layout.toolbar.width).toBeGreaterThan(0); expect(layout.toolbar.height).toBeGreaterThan(0); expect(layout.toolbar.bottom).toBeLessThanOrEqual(layout.height); expect(layout.sides).toBe(0); expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width); expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height);
    expect(layout.shellTopSpace).toBeGreaterThanOrEqual(0); expect(layout.shellBottomSpace).toBeGreaterThanOrEqual(0); expect(Math.abs(layout.shellLeftSpace - layout.shellRightSpace)).toBeLessThanOrEqual(2); expect(Math.abs((layout.shell.left + layout.shell.width / 2) - (layout.content.left + (layout.content.right - layout.content.left) / 2))).toBeLessThanOrEqual(2); expect(layout.hudToBoard).toBeGreaterThanOrEqual(4);
    expect(layout.gutter.left).toBeGreaterThanOrEqual(0); expect(layout.gutter.left).toBeLessThanOrEqual(12); expect(layout.gutter.right).toBeGreaterThanOrEqual(0); expect(layout.gutter.right).toBeLessThanOrEqual(12); expect(layout.gutter.top).toBeGreaterThanOrEqual(0); expect(layout.gutter.top).toBeLessThanOrEqual(8); expect(layout.gutter.bottom).toBeGreaterThanOrEqual(0); expect(layout.gutter.bottom).toBeLessThanOrEqual(8);
    expect(layout.tile.width).toBeGreaterThanOrEqual(60); expect(layout.tile.width).toBeLessThanOrEqual(109); expect(Math.abs((layout.hud.left + layout.hud.width / 2) - (layout.board.left + layout.board.width / 2))).toBeLessThanOrEqual(1);
    expect(layout.gap).toBe(3); expect(Math.abs(layout.tile.width - layout.tile.height)).toBeLessThanOrEqual(1); expect(layout.image.width).toBeLessThan(layout.tile.width * .82); expect(layout.image.height).toBeLessThan(layout.tile.height * .82); expect(layout.image.width).toBeGreaterThan(layout.tile.width * .7); expect(layout.background).toMatch(/^rgb\(/); expect(layout.backgroundImage).toContain('linear-gradient'); expect(layout.boxShadow).not.toBe('none'); expect(layout.boxShadow).not.toContain('8px'); expect(layout.frontBackground).toContain('linear-gradient'); expect(layout.frontHighlight).toContain('inset'); expect(layout.frontBorder).not.toBe('rgba(0, 0, 0, 0)'); expect(layout.baseHeight).toBe('4px'); expect(layout.baseBackground).toContain('linear-gradient');
    expect(new Set(layout.types).size).toBe(24); expect([...new Set(layout.types)].every((type) => layout.types.filter((item) => item === type).length === 4)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${viewport.width}x${viewport.height}-desktop.png`) });
  });
}

test('toolbar reserves board space and the lowest board row remains clickable', async ({ page }) => {
  await startDesktopGame(page, { width: 1180, height: 620 });
  const layout = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    const hud = document.querySelector<HTMLElement>('[data-testid="game-hud"]')!.getBoundingClientRect();
    const toolbar = document.querySelector<HTMLElement>('[data-testid="toolbar-root"]')!.getBoundingClientRect();
    return { board, hud, toolbar, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight, bodyOverflowY: getComputedStyle(document.body).overflowY };
  });
  expect(layout.hud.top).toBeGreaterThanOrEqual(0); expect(layout.board.top).toBeGreaterThanOrEqual(layout.hud.bottom); expect(layout.board.bottom).toBeLessThanOrEqual(layout.toolbar.top); expect(layout.toolbar.bottom).toBeLessThanOrEqual(layout.documentHeight); expect(['auto', 'visible', 'hidden']).toContain(layout.bodyOverflowY);
  const lowestTile = page.locator('.tile[data-row="7"]').first();
  await lowestTile.click();
  await expect(lowestTile).toHaveClass(/selected/);
});

test('toolbar contains only Pause, Shuffle, and Hint in a centered three-action layout', async ({ page }) => {
  await startDesktopGame(page);
  const toolbarRoot = page.getByTestId('toolbar-root');
  await expect(toolbarRoot.locator('.ui-toolbar__buttons .ui-action-button')).toHaveCount(3);
  await expect(toolbarRoot.getByRole('button', { name: 'Pause' })).toHaveCount(1);
  await expect(toolbarRoot.getByRole('button', { name: 'Shuffle' })).toHaveCount(1);
  await expect(toolbarRoot.getByRole('button', { name: 'Hint' })).toHaveCount(1);
  await expect(page.getByTestId('restart-button')).toHaveCount(0);
  const layout = await page.locator('.ui-toolbar__buttons').evaluate((buttons) => {
    const rect = buttons.getBoundingClientRect();
    const children = [...buttons.children].map((button) => (button as HTMLElement).getBoundingClientRect());
    return { centered: Math.abs(rect.left + rect.width / 2 - innerWidth / 2), gaps: [children[1]!.left - children[0]!.right, children[2]!.left - children[1]!.right] };
  });
  expect(layout.centered).toBeLessThanOrEqual(1); expect(layout.gaps[0]).toBeCloseTo(layout.gaps[1]!, 1);
});

test('idle timer updates do not reconstruct or move action buttons', async ({ page }) => {
  await startDesktopGame(page);
  const before = await page.evaluate(() => {
    const toolbar = document.querySelector<HTMLElement>('[data-testid="toolbar-root"]')!;
    const buttons = [...toolbar.querySelectorAll<HTMLElement>('.ui-action-button')];
    buttons.forEach((button, index) => { button.dataset.stabilityProbe = String(index); });
    return buttons.map((button) => {
      const rect = button.getBoundingClientRect();
      return { rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, opacity: getComputedStyle(button).opacity, transform: getComputedStyle(button).transform };
    });
  });
  await page.waitForTimeout(1_200);
  const after = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-stability-probe]')].map((button) => {
    const rect = button.getBoundingClientRect();
    return { rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, opacity: getComputedStyle(button).opacity, transform: getComputedStyle(button).transform };
  }));
  expect(after).toEqual(before);
});

test('desktop pause freezes time and resume restores play after fullscreen failure', async ({ page }) => {
  await disableImmersiveApis(page, 'reject'); await startDesktopGame(page); await page.getByTestId('pause-button').click(); const frozen = await page.getByTestId('timer').textContent(); await page.waitForTimeout(1_100); await expect(page.getByTestId('timer')).toHaveText(frozen ?? ''); await page.getByTestId('resume-button').click(); await page.waitForTimeout(1_100); expect(await page.getByTestId('timer').textContent()).not.toBe(frozen); await expect(page.locator('.tile')).toHaveCount(96);
});

test('iPad-style pointer play does not retain button focus and keeps controls keyboard-focusable', async ({ page }) => {
  await startDesktopGame(page, { width: 1366, height: 1024 });
  await expect(page.locator('input:not([data-testid="developer-jump-input"]):visible, textarea:visible, [contenteditable]:visible, [autofocus]:visible')).toHaveCount(0);
  const activeElement = (): Promise<string> => page.evaluate(() => document.activeElement?.tagName ?? '');
  await page.locator('.tile').first().click(); await page.waitForTimeout(20); expect(await activeElement()).toBe('BODY');
  await page.getByTestId('hint-button').click(); await page.waitForTimeout(20); expect(await activeElement()).toBe('BODY');
  await page.getByTestId('shuffle-button').click(); await page.waitForTimeout(20); expect(await activeElement()).toBe('BODY');
  await page.getByTestId('pause-button').click(); await page.waitForTimeout(20); expect(await activeElement()).toBe('SECTION');
  expect(await page.getByTestId('hint-button').evaluate((button) => button.tabIndex)).toBe(0);
  await expect(page.getByRole('button', { name: 'Hint' })).toHaveCount(1);
});

test('iPad landscape keeps a floating board and visible outer path', async ({ page }) => {
  await startDesktopGame(page, { width: 1280, height: 800 });
  const before = await page.evaluate(() => ({ board: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(), gap: getComputedStyle(document.querySelector('.board')!).gap }));
  await page.getByTestId('hint-button').click();
  const coordinates = await page.locator('.tile.hinted').evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
  for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).click();
  await expect.poll(() => page.locator('[data-testid="connection-path"] polyline').evaluate((line) => !line.hasAttribute('hidden'))).toBe(true);
  const after = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); const layer = document.querySelector<SVGSVGElement>('[data-testid="connection-path"]')!.getBoundingClientRect(); const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!.getBoundingClientRect(); const stage = document.querySelector<HTMLElement>('[data-testid="game-stage"]')!; const style = getComputedStyle(stage); const rect = stage.getBoundingClientRect();
    const contentTop = rect.top + parseFloat(style.paddingTop); const contentBottom = rect.bottom - parseFloat(style.paddingBottom);
    return { board, gap: getComputedStyle(document.querySelector('.board')!).gap, topSpace: shell.top - contentTop, bottomSpace: contentBottom - shell.bottom, outerPath: layer.width > board.width && layer.height > board.height, overflow: getComputedStyle(document.querySelector('.board-wrap')!).overflow, active: document.activeElement?.tagName };
  });
  expect(after.board.width).toBeCloseTo(before.board.width, 2); expect(after.board.height).toBeCloseTo(before.board.height, 2); expect(after.gap).toBe(before.gap); expect(Math.abs(after.topSpace - after.bottomSpace)).toBeLessThanOrEqual(2); expect(after.outerPath).toBe(true); expect(after.overflow).toBe('visible'); expect(after.active).toBe('BODY');
});

test('fullscreen and resize keep the logical board while recentering the game stage', async ({ page }) => {
  await startDesktopGame(page, { width: 1180, height: 820 });
  const before = await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null));
  await page.evaluate(() => document.dispatchEvent(new Event('fullscreenchange'))); await page.waitForTimeout(40);
  await page.setViewportSize({ width: 1366, height: 1024 }); await page.waitForTimeout(40);
  const after = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>('[data-testid="game-stage"]')!; const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!; const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!; const stageRect = stage.getBoundingClientRect(); const shellRect = shell.getBoundingClientRect(); const style = getComputedStyle(stage);
    const top = shellRect.top - (stageRect.top + parseFloat(style.paddingTop)); const bottom = (stageRect.bottom - parseFloat(style.paddingBottom)) - shellRect.bottom;
    return { cells: document.querySelectorAll('.tile-cell').length, tiles: [...document.querySelectorAll<HTMLElement>('.tile-cell')].map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null), rows: board.dataset.rows, columns: board.dataset.columns, centered: Math.abs(top - bottom) };
  });
  expect(after.cells).toBe(120); expect(after.tiles).toEqual(before); expect(after.rows).toBe('8'); expect(after.columns).toBe('15'); expect(after.centered).toBeLessThanOrEqual(10);
});

test('board shell exposes all four outer SVG gutters', async ({ page }, testInfo) => {
  await startDesktopGame(page, { width: 1920, height: 1080 });
  await triggerLegalMatch(page);
  await expect.poll(() => page.locator('[data-testid="connection-path"] polyline').evaluate((line) => !line.hasAttribute('hidden'))).toBe(true);
  await page.locator('[data-testid="board-shell"]').screenshot({ path: testInfo.outputPath('1920x1080-board-shell-path-closeup.png') });
  for (const direction of ['top', 'bottom', 'left', 'right'] as const) {
    const visible = await page.evaluate((edge) => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(); const layer = document.querySelector<SVGSVGElement>('[data-testid="connection-path"]')!; const rect = layer.getBoundingClientRect(); const line = layer.querySelector<SVGPolylineElement>('polyline')!;
      const centerX = board.left - rect.left + board.width / 2; const centerY = board.top - rect.top + board.height / 2;
      const grid = { left: board.left - rect.left, top: board.top - rect.top, right: board.right - rect.left, bottom: board.bottom - rect.top };
      const outer = edge === 'top' ? { x: centerX, y: grid.top / 2 } : edge === 'bottom' ? { x: centerX, y: (grid.bottom + rect.height) / 2 } : edge === 'left' ? { x: grid.left / 2, y: centerY } : { x: (grid.right + rect.width) / 2, y: centerY };
      line.setAttribute('points', `${centerX},${centerY} ${outer.x},${outer.y}`); line.removeAttribute('hidden');
      return { outsideGrid: outer.x < grid.left || outer.x > grid.right || outer.y < grid.top || outer.y > grid.bottom, layerContainsPoint: outer.x >= 0 && outer.x <= rect.width && outer.y >= 0 && outer.y <= rect.height, gutters: { top: grid.top, bottom: rect.height - grid.bottom, left: grid.left, right: rect.width - grid.right }, visible: !line.hasAttribute('hidden') };
    }, direction);
    expect(visible.outsideGrid).toBe(true); expect(visible.layerContainsPoint).toBe(true); expect(visible.visible).toBe(true);
    expect(visible.gutters.top).toBeGreaterThan(0); expect(visible.gutters.bottom).toBeGreaterThan(0); expect(visible.gutters.left).toBeGreaterThan(0); expect(visible.gutters.right).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath(`1920x1080-outer-${direction}-path.png`) });
  }
});

test('match particles are bounded, animated, and cleared by game controls', async ({ page }, testInfo) => {
  await startDesktopGame(page, { width: 1280, height: 800 });
  await triggerLegalMatch(page); await expect(page.locator('[data-testid="match-particle"]')).toHaveCount(8);
  const active = await page.locator('[data-testid="match-particle"]').first().evaluate((particle) => ({ animation: getComputedStyle(particle).animationName, duration: getComputedStyle(particle).animationDuration, parent: particle.parentElement?.dataset.testid }));
  expect(active.animation).toBe('match-particle'); expect(active.duration).toBe('0.42s'); expect(active.parent).toBe('effects-layer'); await page.screenshot({ path: testInfo.outputPath('1280x800-match-particles.png') });
  expect(await page.locator('.tile-cell')).toHaveCount(120); await expect(page.getByTestId('game-hud')).toHaveClass(/ui-hud/);
  await page.getByTestId('pause-button').click(); await expect(page.locator('[data-testid="match-particle"]')).toHaveCount(0);
  await page.getByTestId('resume-button').click(); await triggerLegalMatch(page); await expect(page.locator('[data-testid="match-particle"]')).toHaveCount(8); await page.getByTestId('shuffle-button').click(); await expect(page.locator('[data-testid="match-particle"]')).toHaveCount(0);
  await page.waitForTimeout(480); await expect(page.locator('.effect-particle')).toHaveCount(0);
});

test('win feedback layer is lightweight and reduced motion removes movement', async ({ page }, testInfo) => {
  await startDesktopGame(page, { width: 1366, height: 1024 });
  const previewWin = async (): Promise<void> => {
    await page.evaluate(() => {
      const shell = document.querySelector<HTMLElement>('[data-testid="board-shell"]')!; const layer = document.querySelector<HTMLElement>('[data-testid="effects-layer"]')!; const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!; const boardRect = board.getBoundingClientRect(); const layerRect = layer.getBoundingClientRect();
      shell.classList.add('win-feedback');
      Array.from({ length: 20 }, (_, index) => { const side = index % 4; const progress = ((index % 5) + .5) / 5; const x = side === 0 || side === 2 ? boardRect.left - layerRect.left + boardRect.width * progress : side === 1 ? boardRect.right - layerRect.left + 4 : boardRect.left - layerRect.left - 4; const y = side === 1 || side === 3 ? boardRect.top - layerRect.top + boardRect.height * progress : side === 0 ? boardRect.top - layerRect.top - 4 : boardRect.bottom - layerRect.top + 4; const particle = document.createElement('i'); particle.className = 'effect-particle win-particle'; particle.dataset.tone = ['cream', 'gold', 'cyan', 'orange'][index % 4]!; particle.style.setProperty('--particle-origin-x', `${x}px`); particle.style.setProperty('--particle-origin-y', `${y}px`); particle.style.setProperty('--particle-offset-x', `${index % 2 ? 18 : -18}px`); particle.style.setProperty('--particle-offset-y', `${index % 3 ? -12 : 12}px`); particle.style.setProperty('--particle-size', '6px'); layer.append(particle); });
    });
  };
  await previewWin(); await expect(page.locator('.win-particle')).toHaveCount(20); await expect(page.locator('[data-testid="board-shell"]')).toHaveClass(/win-feedback/); await page.screenshot({ path: testInfo.outputPath('1366x1024-win-feedback.png') });
  await page.setViewportSize({ width: 1920, height: 1080 }); await page.screenshot({ path: testInfo.outputPath('1920x1080-win-feedback.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await page.locator('.win-particle').first().evaluate((particle) => getComputedStyle(particle).animationName);
  expect(reduced).toBe('effect-fade');
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-testid="board-shell"]')!.classList.remove('win-feedback'); document.querySelector<HTMLElement>('[data-testid="effects-layer"]')!.replaceChildren(); }); await expect(page.locator('.effect-particle')).toHaveCount(0);
});

test('desktop grid cells and tile geometry remain fixed after most tiles are removed', async ({ page }, testInfo) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
    await startDesktopGame(page, viewport);
    const before = await page.evaluate(() => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
      const tiles = [...document.querySelectorAll<HTMLElement>('.tile')].slice(0, 3).map((tile) => { const rect = tile.getBoundingClientRect(); return { row: tile.dataset.row, col: tile.dataset.col, width: rect.width, height: rect.height }; });
      return { board, tiles, cells: document.querySelectorAll('.tile-cell').length };
    });
    await page.evaluate(() => { [...document.querySelectorAll<HTMLButtonElement>('.tile')].slice(0, 90).forEach((tile) => { tile.classList.add('removed'); tile.disabled = true; tile.tabIndex = -1; tile.replaceChildren(); tile.parentElement?.classList.add('is-empty'); }); });
    const after = await page.evaluate(() => {
      const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
      const tiles = [...document.querySelectorAll<HTMLElement>('.tile:not(.removed)')].slice(0, 3).map((tile) => { const rect = tile.getBoundingClientRect(); return { row: tile.dataset.row, col: tile.dataset.col, width: rect.width, height: rect.height }; });
      const removed = document.querySelector<HTMLElement>('.tile.removed')!;
      return { board, tiles, cells: document.querySelectorAll('.tile-cell').length, active: document.querySelectorAll('.tile:not(.removed)').length, removedBackground: getComputedStyle(removed).backgroundColor, removedBorder: getComputedStyle(removed).borderWidth, removedShadow: getComputedStyle(removed).boxShadow, removedBase: getComputedStyle(removed, '::after').display, removedFront: getComputedStyle(removed, '::before').display, removedImages: removed.querySelectorAll('img').length };
    });
    expect(after.cells).toBe(120); expect(after.active).toBe(6); expect(after.board).toEqual(before.board);
    expect(after.removedBackground).toBe('rgba(0, 0, 0, 0)'); expect(after.removedBorder).toBe('1px'); expect(after.removedShadow).toBe('none'); expect(after.removedBase).toBe('none'); expect(after.removedFront).toBe('none'); expect(after.removedImages).toBe(0);
    for (const tile of after.tiles) { expect(Math.abs(tile.width - tile.height)).toBeLessThanOrEqual(2); expect(Math.abs(tile.width - before.tiles[0]!.width)).toBeLessThanOrEqual(2); }
    await page.screenshot({ path: testInfo.outputPath(`${viewport.width}x${viewport.height}-late-board.png`) });
  }
});

test('desktop visual states preserve cell geometry and a matched pair preserves board geometry and gap', async ({ page }, testInfo) => {
  await startDesktopGame(page, { width: 1280, height: 800 });
  const before = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    const cell = document.querySelector<HTMLElement>('.tile-cell')!.getBoundingClientRect(); const tile = document.querySelector<HTMLElement>('.tile')!.getBoundingClientRect();
    return { board, cell, tile: { width: tile.width, height: tile.height }, gap: getComputedStyle(document.querySelector('.board')!).columnGap };
  });
  const first = page.locator('.tile').first();
  await first.hover(); const hoverTile = await first.evaluate((tile) => { const rect = tile.getBoundingClientRect(); return { width: rect.width, height: rect.height, transform: getComputedStyle(tile).transform }; });
  expect(hoverTile.width).toBeCloseTo(before.tile.width, 4); expect(hoverTile.height).toBeCloseTo(before.tile.height, 4); expect(hoverTile.transform).not.toBe('none');
  await page.mouse.down(); const pressedTile = await first.evaluate((tile) => { const rect = tile.getBoundingClientRect(); return { width: rect.width, height: rect.height, transform: getComputedStyle(tile).transform }; });
  expect(pressedTile.width).toBeCloseTo(before.tile.width, 4); expect(pressedTile.height).toBeCloseTo(before.tile.height, 4); expect(pressedTile.transform).not.toBe('none'); await page.mouse.up(); await expect(first).toHaveClass(/selected/); await page.screenshot({ path: testInfo.outputPath('1280x800-selected.png') });
  await page.getByTestId('hint-button').click(); await expect(page.locator('.tile.hinted')).toHaveCount(2); await page.screenshot({ path: testInfo.outputPath('1280x800-hinted.png') });
  await first.dispatchEvent('pointerup'); await expect(first).not.toHaveClass(/selected/);
  const mismatched = await page.locator('.tile').evaluateAll((tiles) => {
    const firstTile = tiles[0] as HTMLElement; const secondTile = tiles.find((tile) => (tile as HTMLElement).dataset.tileId !== firstTile.dataset.tileId) as HTMLElement;
    return [{ row: firstTile.dataset.row, col: firstTile.dataset.col }, { row: secondTile.dataset.row, col: secondTile.dataset.col }];
  });
  await page.locator(`[data-row="${mismatched[0]!.row}"][data-col="${mismatched[0]!.col}"]`).dispatchEvent('pointerup');
  await page.locator(`[data-row="${mismatched[1]!.row}"][data-col="${mismatched[1]!.col}"]`).dispatchEvent('pointerup');
  await expect(page.locator('.tile.invalid')).toHaveCount(2); await page.screenshot({ path: testInfo.outputPath('1280x800-invalid.png') });
  const afterStates = await page.evaluate(() => { const tile = document.querySelector<HTMLElement>('.tile')!.getBoundingClientRect(); return { cell: document.querySelector<HTMLElement>('.tile-cell')!.getBoundingClientRect(), tile: { width: tile.width, height: tile.height }, board: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(), gap: getComputedStyle(document.querySelector('.board')!).columnGap }; });
  for (const property of ['width', 'height', 'left', 'top'] as const) { expect(afterStates.cell[property]).toBeCloseTo(before.cell[property], 4); expect(afterStates.board[property]).toBeCloseTo(before.board[property], 4); }
  expect(afterStates.tile.width).toBeCloseTo(before.tile.width, 4); expect(afterStates.tile.height).toBeCloseTo(before.tile.height, 4); expect(afterStates.gap).toBe(before.gap);
  await page.waitForTimeout(300); await triggerLegalMatch(page); await page.waitForTimeout(50);
  const lineAnimation = await page.locator('[data-testid="connection-path"] polyline').evaluate((line) => ({ animation: getComputedStyle(line).animationName, duration: getComputedStyle(line).animationDuration, hidden: line.hasAttribute('hidden') }));
  expect(lineAnimation.hidden).toBe(false); expect(lineAnimation.animation).toContain('path-appear'); expect(lineAnimation.animation).toContain('path-fade'); expect(lineAnimation.duration).toContain('0.12s'); expect(lineAnimation.duration).toContain('0.08s');
  await page.screenshot({ path: testInfo.outputPath('1280x800-line.png') });
  await expect(page.locator('.tile.removing')).toHaveCount(2);
  const removal = await page.locator('.tile.removing').first().evaluate((tile) => ({ animation: getComputedStyle(tile).animationName, duration: getComputedStyle(tile).animationDuration, rect: tile.getBoundingClientRect(), cell: tile.parentElement!.getBoundingClientRect(), board: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect() }));
  expect(removal.animation).toBe('tile-remove'); expect(removal.duration).toBe('0.16s'); expect(removal.rect.width).toBeLessThanOrEqual(before.tile.width); expect(removal.rect.height).toBeLessThanOrEqual(before.tile.height); expect(removal.cell.width).toBeCloseTo(before.cell.width, 1); expect(removal.cell.height).toBeCloseTo(before.cell.height, 1); expect(removal.board.width).toBeCloseTo(before.board.width, 2); expect(removal.board.height).toBeCloseTo(before.board.height, 2);
  await page.screenshot({ path: testInfo.outputPath('1280x800-remove.png') }); await page.waitForTimeout(190);
  const afterMatch = await page.evaluate(() => ({ board: document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect(), gap: getComputedStyle(document.querySelector('.board')!).columnGap, cells: document.querySelectorAll('.tile-cell').length, removed: document.querySelectorAll('.tile.removed').length }));
  for (const property of ['width', 'height', 'left', 'top'] as const) expect(afterMatch.board[property]).toBeCloseTo(before.board[property], 4);
  expect(afterMatch.gap).toBe(before.gap); expect(afterMatch.cells).toBe(120); expect(afterMatch.removed).toBe(2);
  await page.screenshot({ path: testInfo.outputPath('1280x800-mid-board.png') });
});

test('desktop hint highlights exactly one legal pair without rebuilding the board', async ({ page }, testInfo) => {
  await startDesktopGame(page, { width: 1280, height: 800 });
  const before = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    const probe = document.querySelector<HTMLElement>('.tile')!;
    probe.dataset.hintProbe = 'true';
    return { board: { width: board.width, height: board.height, left: board.left, top: board.top } };
  });
  await page.getByTestId('hint-button').click();
  const hinted = page.locator('.tile.hinted');
  await expect(page.getByTestId('hint-count')).toHaveText('10');
  await expect(hinted).toHaveCount(2);
  const visible = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll<HTMLElement>('.tile.hinted')];
    const board = document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect();
    const normal = document.querySelector<HTMLElement>('.tile:not(.hinted)')!;
    return {
      board: { width: board.width, height: board.height, left: board.left, top: board.top },
      probeStillPresent: Boolean(document.querySelector('[data-hint-probe="true"]')),
      normalBorder: getComputedStyle(normal, '::before').borderColor,
      tiles: tiles.map((tile) => {
        const rect = tile.getBoundingClientRect(); const front = getComputedStyle(tile, '::before'); const base = getComputedStyle(tile, '::after'); const style = getComputedStyle(tile);
        return { id: tile.dataset.tileId, width: rect.width, height: rect.height, outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth, outlineColor: style.outlineColor, shadow: style.boxShadow, animation: style.animationName, animationDuration: style.animationDuration, frontBorder: front.borderColor, frontBackground: front.backgroundImage, baseDisplay: base.display, baseHeight: base.height, imageCount: tile.querySelectorAll('img').length };
      }),
    };
  });
  expect(visible.board).toEqual(before.board); expect(visible.probeStillPresent).toBe(true); expect(visible.tiles.map((tile) => tile.id)).toEqual([visible.tiles[0]!.id, visible.tiles[0]!.id]);
  for (const tile of visible.tiles) {
    expect(Math.abs(tile.width - tile.height)).toBeLessThanOrEqual(1); expect(tile.outlineStyle).toBe('solid'); expect(tile.outlineWidth).toBe('3px'); expect(tile.outlineColor).toBe('rgb(255, 209, 102)'); expect(tile.shadow).not.toBe('none'); expect(tile.animation).toBe('hint-settle'); expect(tile.animationDuration).toBe('0.36s'); expect(tile.frontBackground).toContain('linear-gradient'); expect(tile.baseDisplay).not.toBe('none'); expect(tile.baseHeight).toBe('4px'); expect(tile.imageCount).toBe(1);
  }
  await page.screenshot({ path: testInfo.outputPath('1280x800-hint-visible.png') }); await page.screenshot({ path: testInfo.outputPath('1280x800-hint.png') });
  await expect(hinted).toHaveCount(0, { timeout: 1_500 });
  const restored = await page.locator(`[data-row="${await page.locator('.tile').first().getAttribute('data-row')}"][data-col="${await page.locator('.tile').first().getAttribute('data-col')}"]`).evaluate((tile) => ({ hint: tile.classList.contains('hinted'), outline: getComputedStyle(tile).outlineStyle }));
  expect(restored).toEqual({ hint: false, outline: 'none' });
  await page.screenshot({ path: testInfo.outputPath('1280x800-hint-cleared.png') });

  await page.getByTestId('hint-button').click(); await expect(hinted).toHaveCount(2); await page.getByTestId('pause-button').click(); await expect(hinted).toHaveCount(0); await page.getByTestId('resume-button').click(); await expect(page.locator('.tile-cell')).toHaveCount(120); await expect(hinted).toHaveCount(0);
  await page.getByTestId('hint-button').click(); await expect(hinted).toHaveCount(2); await page.getByTestId('shuffle-button').click(); await expect(hinted).toHaveCount(0); await expect(page.locator('.tile-cell')).toHaveCount(120);
  await page.getByTestId('hint-button').click(); await expect(hinted).toHaveCount(2);
  const coordinates = await hinted.evaluateAll((tiles) => tiles.map((tile) => ({ row: (tile as HTMLElement).dataset.row!, col: (tile as HTMLElement).dataset.col! })));
  for (const coordinate of coordinates) await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).dispatchEvent('pointerup');
  await expect(hinted).toHaveCount(0); await page.waitForTimeout(380); await expect(page.locator('.tile.removed')).toHaveCount(2); await expect(page.locator('.tile-cell')).toHaveCount(120);
});
