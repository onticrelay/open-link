import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const progress = { schemaVersion: 2, currentStage: 146, highestStageReached: 146, totalStagesCompleted: 145, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null };

test('Stage badge keeps its height and gains horizontal breathing room for long stage labels', async ({ page }, testInfo) => {
  await disableImmersiveApis(page);
  if (testInfo.project.name.includes('mobile')) await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript((savedProgress) => {
    localStorage.setItem('open-link.progress', JSON.stringify(savedProgress));
    localStorage.setItem('open-link.settings', JSON.stringify({ musicVolume: 70, soundVolume: 70, language: 'en' }));
  }, progress);
  await page.goto('./');
  await page.getByTestId('play-button').click();
  const stageBadge = page.locator('.ui-hud__stage');
  await expect(stageBadge).toHaveText('Stage 146');
  const metrics = await stageBadge.evaluate((stage) => {
    const rect = (element: Element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    };
    const badge = rect(stage);
    const cell = rect(stage.parentElement!);
    const hud = rect(stage.closest<HTMLElement>('.ui-hud')!);
    const progressPanel = rect(document.querySelector<HTMLElement>('.ui-hud__progress-time')!);
    const labels = ['Stage 1', 'Stage 99', 'Stage 146', 'Stage 999', 'Stage 1000'].map((label) => {
      stage.textContent = label;
      return { label, fits: stage.scrollWidth <= stage.clientWidth };
    });
    return { badge, cell, hud, progressPanel, labels };
  });
  const width = testInfo.project.name.includes('mobile') ? 92 : 108;
  expect(metrics.badge.width).toBe(width);
  expect(metrics.badge.height).toBe(testInfo.project.name.includes('mobile') ? 40 : 48);
  expect(metrics.badge.left + metrics.badge.width / 2).toBeCloseTo(metrics.cell.left + metrics.cell.width / 2, 1);
  expect(metrics.labels.every(({ fits }) => fits)).toBe(true);
  expect(metrics.badge.left).toBeGreaterThanOrEqual(metrics.hud.left - 1);
  expect(metrics.badge.right).toBeLessThanOrEqual(metrics.progressPanel.left + 1);
  await stageBadge.evaluate((stage) => { stage.textContent = 'Stage 146'; });
  await page.screenshot({ path: `artifacts/hud-stage-badge/${testInfo.project.name}-stage-146.png` });
});
