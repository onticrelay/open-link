import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

test.use({ video: 'on', viewport: { width: 1280, height: 720 } });

async function expectNativeAlpha(panel: import('@playwright/test').Locator): Promise<void> {
  const pixels = await panel.evaluate(async (node) => {
    const image = node as HTMLImageElement;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(image, 0, 0);
    const points = [[0, 0], [canvas.width - 1, 0], [0, canvas.height - 1], [canvas.width - 1, canvas.height - 1]];
    return { naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, cornerAlpha: points.map(([x, y]) => context.getImageData(x!, y!, 1, 1).data[3]) };
  });
  expect(pixels).toEqual({ naturalWidth: 1536, naturalHeight: 1024, cornerAlpha: [0, 0, 0, 0] });
  await expect(panel).toHaveCSS('object-fit', 'contain');
  await expect(panel).toHaveCSS('clip-path', 'none');
  await expect(panel).toHaveCSS('mask-image', 'none');
}

test('renders regenerated Victory and Failure panels with native alpha', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes('mobile'), 'Production preview is captured at 1280x720');
  await disableImmersiveApis(page);
  await page.addInitScript(() => localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 7, highestStageReached: 7, totalStagesCompleted: 6, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: '2026-08-06' })));
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await page.getByTestId('developer-win').click();
  const panel = page.locator('.result-dialog__panel');
  await expect(panel).toHaveAttribute('src', /\/assets\/v-[^/]+\.png$/);
  await expectNativeAlpha(panel);
  await page.waitForTimeout(1_500);
  await page.screenshot({ path: testInfo.outputPath('after-victory.png') });
  await page.waitForTimeout(600);

  await page.getByTestId('next-level-button').click();
  await page.getByTestId('developer-lose').click();
  await expect(panel).toHaveAttribute('src', /\/assets\/loss-[^/]+\.png$/);
  await expectNativeAlpha(panel);
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('after-failure.png') });
  await page.waitForTimeout(800);
});
