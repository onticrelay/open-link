import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const phones = [{ name: 'iphone-844x390', width: 844, height: 390 }, { name: 'android-915x412', width: 915, height: 412 }, { name: 'iphone-932x430', width: 932, height: 430 }] as const;
const stageThree = { schemaVersion: 2, currentStage: 3, highestStageReached: 3, totalStagesCompleted: 2, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test.beforeEach(async ({ page }) => disableImmersiveApis(page));

for (const phone of phones) test(`visual occupied boundary diagnostic at ${phone.name}`, async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'Requires mobile presentation');
  await page.setViewportSize(phone); await page.goto('./');
  await page.evaluate((progress) => localStorage.setItem('open-link.progress', JSON.stringify(progress)), stageThree);
  await page.reload(); await page.getByTestId('play-button').click(); await expect(page.locator('.tile img').first()).toBeVisible();
  await page.locator('.tile img').evaluateAll(async (images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode().catch(() => undefined))));

  const metrics = await page.evaluate(() => {
    type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };
    const box = (rect: DOMRect): Box => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height });
    const safe = box(document.querySelector<HTMLElement>('.virtual-game-stage')!.getBoundingClientRect());
    const board = box(document.querySelector<HTMLElement>('[data-testid="game-board"]')!.getBoundingClientRect());
    const opaqueBoxes: Box[] = [];
    for (const image of document.querySelectorAll<HTMLImageElement>('.tile:not(.removed):not(.removing) img')) {
      const rect = image.getBoundingClientRect(); const width = image.naturalWidth; const height = image.naturalHeight;
      if (!width || !height || !rect.width || !rect.height) continue;
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true }); if (!context) continue;
      context.drawImage(image, 0, 0, width, height); const pixels = context.getImageData(0, 0, width, height).data;
      let minX = width; let minY = height; let maxX = -1; let maxY = -1;
      for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) if (pixels[(y * width + x) * 4 + 3]! > 8) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
      if (maxX < minX || maxY < minY) continue;
      const left = rect.left + minX / width * rect.width; const top = rect.top + minY / height * rect.height;
      const right = rect.left + (maxX + 1) / width * rect.width; const bottom = rect.top + (maxY + 1) / height * rect.height;
      opaqueBoxes.push({ left, top, right, bottom, width: right - left, height: bottom - top });
    }
    const sprite: Box = { left: Math.min(...opaqueBoxes.map((entry) => entry.left)), top: Math.min(...opaqueBoxes.map((entry) => entry.top)), right: Math.max(...opaqueBoxes.map((entry) => entry.right)), bottom: Math.max(...opaqueBoxes.map((entry) => entry.bottom)), width: 0, height: 0 };
    sprite.width = sprite.right - sprite.left; sprite.height = sprite.bottom - sprite.top;
    return { viewport: { width: visualViewport?.width ?? innerWidth, height: visualViewport?.height ?? innerHeight }, safe, board, sprite, imageCount: opaqueBoxes.length, spritePercentOfSafe: sprite.width / safe.width * 100, spritePercentOfBoard: sprite.width / board.width * 100 };
  });
  expect(metrics.imageCount).toBeGreaterThan(0); expect(metrics.sprite.width).toBeGreaterThan(0);

  await page.evaluate((value) => {
    const draw = (name: string, bounds: { left: number; top: number; width: number; height: number }, color: string, label: string) => {
      const overlay = document.createElement('div'); overlay.dataset.debugBoundary = name;
      Object.assign(overlay.style, { position: 'fixed', zIndex: '2000', pointerEvents: 'none', left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px`, border: `3px solid ${color}`, boxSizing: 'border-box' });
      const caption = document.createElement('span'); caption.textContent = label;
      Object.assign(caption.style, { position: 'absolute', left: '3px', top: '3px', padding: '2px 5px', color: '#fff', background: color, font: 'bold 11px monospace', whiteSpace: 'nowrap' }); overlay.append(caption); document.body.append(overlay);
    };
    draw('safe', value.safe, '#ff2020', `RED SAFE ${value.safe.width.toFixed(1)}px`);
    draw('board', value.board, '#147df5', `BLUE BOARD ${value.board.width.toFixed(1)}px`);
    draw('sprite', value.sprite, '#00a83b', `GREEN VISIBLE SPRITES ${value.sprite.width.toFixed(1)}px / ${value.spritePercentOfSafe.toFixed(1)}% SAFE`);
  }, metrics);
  console.log(`[phase-18-8] ${phone.name} ${JSON.stringify(metrics)}`);
  await page.screenshot({ path: testInfo.outputPath(`${phone.name}-visual-boundaries.png`) });
});
