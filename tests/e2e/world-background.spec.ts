import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

const worlds = [
  ['Food Dessert', 'dessert/scenes/dessert-world-master.png'],
  ['Japanese Food', 'japan/scenes/japan-world-master.png', 'v=20260723-161708'],
  ['Coffee Shop', 'coffee/scenes/coffee-world-master.png'],
  ['Forest', 'forest/scenes/forest-world-master.png'],
  ['Ocean', 'ocean/scenes/ocean-world-master.png'],
  ['Cozy Home', 'cozy/scenes/cozy-world-master.png'],
  ['Space', 'speace/scenes/speace-world-master.png'],
  ['Art Studio', 'art/scenes/art-world-master.png'],
] as const;

for (const [index, [name, asset, query]] of worlds.entries()) {
  test(`${name} loads its master background through the shared Forest pipeline`, async ({ page }) => {
    const assetUrl = query ? `${asset}?${query}` : asset;
    await disableImmersiveApis(page);
    await page.addInitScript(({ random }) => {
      Math.random = () => random;
      localStorage.setItem('open-link.progress', JSON.stringify({ schemaVersion: 2, currentStage: 10, highestStageReached: 10, totalStagesCompleted: 9, currentStageSeed: 5370206, stageBestScores: {}, matureBestScore: 0, hintInventory: 10, shuffleInventory: 10, lastDailyRewardDate: null }));
    }, { random: (index + .25) / worlds.length });

    const requestedAssets: string[] = [];
    page.on('response', (response) => {
      if (response.url().includes(`/assets/worlds/${asset}`)) requestedAssets.push(response.url());
    });

    await page.goto('./');
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('game-hud').locator('.ui-theme-badge')).toHaveCount(0);

    const background = page.locator('.world-background');
    await expect(background).toBeVisible();
    const state = await background.evaluate((element) => {
      const image = element.querySelector<HTMLElement>('.world-background__image--base')!;
      const distant = element.querySelector<HTMLElement>('.world-background__image--distant')!;
      const middle = element.querySelector<HTMLElement>('.world-background__image--middle')!;
      const board = element.querySelector<HTMLElement>('.world-background__image--board')!;
      const atmosphere = element.querySelector<HTMLElement>('.world-background__atmosphere')!;
      const style = getComputedStyle(element);
      return {
        source: style.getPropertyValue('--world-background-image'),
        cover: getComputedStyle(image).backgroundSize,
        position: getComputedStyle(image).backgroundPosition,
        distantFilter: getComputedStyle(distant).filter,
        middleFilter: getComputedStyle(middle).filter,
        boardFilter: getComputedStyle(board).filter,
        overlay: getComputedStyle(atmosphere).backgroundColor,
        overlayOpacity: getComputedStyle(atmosphere).opacity,
      };
    });

    expect(state.source).toContain(`/games/open-link/assets/worlds/${assetUrl}`);
    expect(state.cover).toBe('cover');
    expect(state.position).toBe('50% 50%');
    expect(state.distantFilter).toContain('3.5px');
    expect(state.middleFilter).toContain('2px');
    expect(state.boardFilter).toContain('0.75px');
    expect(state.overlay).toBe('rgb(184, 121, 69)');
    expect(state.overlayOpacity).toBe('0.04');
    await expect.poll(() => requestedAssets.some((url) => new URL(url).pathname.endsWith(`/assets/worlds/${asset}`))).toBe(true);
  });
}
