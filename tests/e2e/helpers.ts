import { expect, type Page } from '@playwright/test';

export async function disableImmersiveApis(page: Page, mode: 'missing' | 'reject' = 'missing'): Promise<void> {
  await page.addInitScript((selectedMode) => {
    const fullscreen = selectedMode === 'missing' ? undefined : () => Promise.reject(new Error('denied'));
    document.addEventListener('DOMContentLoaded', () => {
      Object.defineProperty(document.documentElement, 'requestFullscreen', { configurable: true, value: fullscreen });
      Object.defineProperty(document.documentElement, 'webkitRequestFullscreen', { configurable: true, value: fullscreen });
    });
  }, mode);
}

export async function startGame(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('game-board')).toBeVisible();
  const profile = await page.locator('#app').getAttribute('data-device-profile');
  if (profile === 'mobile') {
    await expect(page.locator('.tile')).not.toHaveCount(0);
    expect((await page.locator('.tile').count()) % 4).toBe(0);
  } else await expect(page.locator('.tile')).toHaveCount(profile === 'tablet' ? 48 : 96);
}

export async function triggerLegalMatch(page: Page): Promise<void> {
  await page.getByTestId('hint-button').click();
  const hinted = page.locator('.tile.hinted');
  await expect(hinted).toHaveCount(2);
  const coordinates = await hinted.evaluateAll((elements) => elements.map((element) => ({
    row: Number((element as HTMLElement).dataset.row), col: Number((element as HTMLElement).dataset.col),
  })));
  for (const coordinate of coordinates) {
    await page.locator(`[data-row="${coordinate.row}"][data-col="${coordinate.col}"]`).dispatchEvent('pointerup');
  }
}
