import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { disableImmersiveApis, startGame } from './helpers';

test.beforeEach(async ({ page }) => { await disableImmersiveApis(page); });

async function openPause(page: Page): Promise<void> {
  await startGame(page);
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-menu-actions')).toBeVisible();
}

test('uses the SVG Button Design System and preserves the session on Continue', async ({ page }, testInfo) => {
  const errors: string[] = []; page.on('pageerror', (error) => errors.push(error.message));
  await openPause(page);
  const before = await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null));
  await expect(page.getByTestId('pause-menu-actions').getByRole('button')).toHaveCount(3);
  await expect(page.getByTestId('restart-button')).toHaveCount(0);
  await expect(page.getByTestId('pause-panel').locator('.ui-art-panel__shell')).toHaveAttribute('src', /panel-pause-v1.*\.png$/);
  const buttons = page.locator('[data-testid="pause-menu-actions"] .ol-button');
  await expect(buttons).toHaveCount(3);
  await expect(buttons.nth(0)).toHaveClass(/ol-button--primary/); await expect(buttons.nth(1)).toHaveClass(/ol-button--secondary/); await expect(buttons.nth(2)).toHaveClass(/ol-button--warning/);
  const surfaces = await page.locator('[data-testid="pause-menu-actions"] .ol-button__surface').evaluateAll((shells) => shells.map((shell) => ({ tagName: shell.tagName, maskImage: getComputedStyle(shell).maskImage || getComputedStyle(shell).webkitMaskImage })));
  expect(surfaces.every(({ tagName, maskImage }) => tagName === 'SPAN' && maskImage !== 'none')).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('desktop-pause-menu.png') });
  await page.getByTestId('resume-button').click();
  await expect(page.getByTestId('status-overlay')).toBeHidden();
  expect(await page.locator('.tile-cell').evaluateAll((cells) => cells.map((cell) => cell.querySelector<HTMLElement>('.tile')?.dataset.tileId ?? null))).toEqual(before);
  await expect(page.getByTestId('pause-button')).toBeFocused();
  expect(errors).toEqual([]);
});

test('uses CSS interaction state, traps focus, and returns to the existing main screen', async ({ page }, testInfo) => {
  await openPause(page);
  const continueButton = page.getByTestId('resume-button');
  await continueButton.hover(); await expect(continueButton).toHaveCSS('filter', /brightness/);
  await page.mouse.down(); await expect(continueButton).toHaveCSS('transform', /matrix/); await page.mouse.up();
  await openPause(page);
  await page.getByTestId('pause-menu-main-menu-button').focus(); await page.keyboard.press('Tab');
  await expect(page.getByTestId('resume-button')).toBeFocused();
  await page.getByTestId('pause-menu-main-menu-button').click();
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await expect(page.getByTestId('status-overlay')).toBeHidden();
  await expect(page.locator('.tile')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('main-menu-after-pause.png') });
});

test('keeps the start and settings menus inside their painted panel safe areas', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await expect(page.getByTestId('start-screen')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('start-screen.png') });
  await page.getByTestId('play-button').click(); await expect(page.getByTestId('game-board')).toBeVisible();
  await page.getByTestId('pause-button').click(); await page.getByTestId('pause-settings-button').click();
  await expect(page.getByTestId('settings-panel')).toBeVisible(); await page.waitForTimeout(250);
  const layout = await page.getByTestId('settings-panel').evaluate((panel) => {
    const panelRect = panel.getBoundingClientRect(); const title = panel.querySelector<HTMLElement>('.ui-art-panel__title')!.getBoundingClientRect();
    const controls = [...panel.querySelectorAll<HTMLElement>('.ui-settings-row, .ui-settings-actions button')].map((element) => element.getBoundingClientRect());
    return { panelRect, title, controls, width: innerWidth, height: innerHeight };
  });
  expect(layout.panelRect.left).toBeGreaterThanOrEqual(0); expect(layout.panelRect.right).toBeLessThanOrEqual(layout.width);
  expect(layout.panelRect.top).toBeGreaterThanOrEqual(0); expect(layout.panelRect.bottom).toBeLessThanOrEqual(layout.height);
  expect(layout.title.top).toBeGreaterThanOrEqual(layout.panelRect.top); expect(layout.title.bottom).toBeLessThanOrEqual(layout.panelRect.bottom);
  expect(layout.controls.every((control) => control.left >= layout.panelRect.left && control.right <= layout.panelRect.right && control.top >= layout.panelRect.top && control.bottom <= layout.panelRect.bottom)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('settings-menu.png') });
});

for (const viewport of [
  { width: 1440, height: 900, name: 'desktop' },
  { width: 1024, height: 768, name: 'tablet-landscape' },
  { width: 844, height: 390, name: 'mobile-landscape' },
]) {
  test(`uses the shared static start background on ${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    await expect(page.getByTestId('start-screen')).toBeVisible();
    await expect(page.getByText('MONAD ARCADE')).toHaveCount(0);
    await expect(page.getByText('Match identical tiles with a path of no more than two turns')).toHaveCount(0);
    await expect(page.getByTestId('menu-progress')).toHaveCount(0);
    await expect(page.getByTestId('menu-inventory')).toHaveCount(0);
    await expect(page.getByTestId('menu-daily')).toHaveCount(0);
    const copyright = page.locator('.ui-start-menu__copyright');
    await expect(copyright).toHaveText('© 2026 Monadocore. All rights reserved.');
    await expect(copyright).toHaveCSS('position', 'fixed');
    await expect(copyright).toHaveCSS('color', 'rgba(255, 255, 255, 0.65)');
    const background = page.locator('.ui-start-menu__background');
    await expect(background).toHaveAttribute('src', /\/assets\/ui\/background\/bg\.png$/);
    await expect(background).toHaveCSS('object-fit', 'cover');
    const logo = page.locator('.ui-start-menu__logo');
    await expect(logo).toHaveAttribute('src', /\/assets\/ui\/branding\/open-link-logo-v1\.png$/);
    await expect(logo).toHaveCSS('transform', /matrix\(1, 0, 0, 1, 0, 24\)/);
    const actions = page.locator('.ui-start-menu__actions');
    await expect(actions).toHaveCSS('transform', /matrix\(1, 0, 0, 1, 0, -52\)/);
    const layout = await background.evaluate((image) => {
      const rect = image.getBoundingClientRect();
      const menu = image.parentElement!.getBoundingClientRect();
      return { rect, menu, complete: (image as HTMLImageElement).complete, naturalWidth: (image as HTMLImageElement).naturalWidth };
    });
    expect(layout.complete).toBe(true);
    expect(layout.naturalWidth).toBeGreaterThan(0);
    expect(layout.rect).toMatchObject({ left: layout.menu.left, top: layout.menu.top, width: layout.menu.width, height: layout.menu.height });
    const measureLayout = async () => page.locator('.ui-start-menu').evaluate((menu) => {
      const rect = (element: Element) => element.getBoundingClientRect().toJSON();
      const logo = menu.querySelector<HTMLImageElement>('.ui-start-menu__logo')!;
      const logoRect = logo.getBoundingClientRect();
      const canvas = document.createElement('canvas'); canvas.width = logo.naturalWidth; canvas.height = logo.naturalHeight;
      const context = canvas.getContext('2d')!; context.drawImage(logo, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let visibleBottom = 0;
      for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) if (pixels[(y * canvas.width + x) * 4 + 3]! > 8) visibleBottom = y + 1;
      const actions = menu.querySelector<HTMLElement>('.ui-start-menu__actions')!;
      const buttons = [...actions.querySelectorAll<HTMLElement>('button')];
      const buttonRects = buttons.map(rect);
      const copyright = menu.querySelector<HTMLElement>('.ui-start-menu__copyright')!;
      const copyrightRect = copyright.getBoundingClientRect();
      const developer = document.querySelector<HTMLElement>('.developer-panel');
      return {
        viewport: { width: innerWidth, height: innerHeight }, logo: rect(logo), logoVisibleBottom: logoRect.top + visibleBottom / logo.naturalHeight * logoRect.height,
        actions: rect(actions), buttons: buttonRects,
        buttonGaps: buttonRects.slice(1).map((button, index) => button.top - buttonRects[index]!.bottom),
        copyright: rect(copyright), copyrightText: (() => { const range = document.createRange(); range.selectNodeContents(copyright); return range.getBoundingClientRect().toJSON(); })(), copyrightBottomGap: innerHeight - copyrightRect.bottom,
        copyrightCentered: Math.abs(copyrightRect.left + copyrightRect.width / 2 - innerWidth / 2) < 1,
        logoToStartGap: buttonRects[0]!.top - (logoRect.top + visibleBottom / logo.naturalHeight * logoRect.height),
        exitToCopyrightGap: copyrightRect.top - buttonRects.at(-1)!.bottom,
        developer: developer ? rect(developer) : null,
      };
    });
    let beforeLayout: Awaited<ReturnType<typeof measureLayout>> | undefined;
    if (testInfo.project.name === 'chromium-desktop' && viewport.name === 'desktop') {
      const beforeStyle = await page.addStyleTag({ content: '.ui-start-menu { --ol-start-menu-offset-y: 0px; } .ui-start-menu > p.ui-start-menu__copyright { position: relative; bottom: auto; left: auto; width: auto; max-width: 430px; }' });
      beforeLayout = await measureLayout();
      await page.screenshot({ path: 'test-results/start-layout/start-before.png' });
      await beforeStyle.evaluate((element) => element.parentElement?.removeChild(element));
    }
    const finalLayout = await measureLayout();
    if (testInfo.project.name === 'chromium-desktop' && viewport.name === 'desktop') {
      await page.screenshot({ path: 'test-results/start-layout/start-after.png' });
      const menu = page.locator('.ui-start-menu');
      const candidates: Record<string, number> = {};
      for (const offset of [-35, -45, -55]) { await menu.evaluate((element, value) => element.style.setProperty('--ol-start-menu-offset-y', `${value}px`), offset); candidates[String(offset)] = (await measureLayout()).actions.top; }
      await menu.evaluate((element) => element.style.removeProperty('--ol-start-menu-offset-y'));
      mkdirSync('test-results/start-layout', { recursive: true });
      writeFileSync('test-results/start-layout/geometry.json', JSON.stringify({ before: beforeLayout, after: finalLayout, candidateActionTops: candidates }, null, 2));
    }
    expect(finalLayout.copyrightBottomGap).toBeGreaterThanOrEqual(20);
    expect(finalLayout.copyrightBottomGap).toBeLessThanOrEqual(28);
    expect(finalLayout.copyrightCentered).toBe(true);
    expect(finalLayout.logoToStartGap).toBeGreaterThanOrEqual(70);
    expect(finalLayout.logoToStartGap).toBeLessThanOrEqual(110);
    expect(finalLayout.exitToCopyrightGap).toBeGreaterThan(0);
    expect(finalLayout.buttons.every((button) => button.width > 0 && button.height > 0)).toBe(true);
    if (finalLayout.developer) expect(finalLayout.copyrightText.left + finalLayout.copyrightText.width <= finalLayout.developer.left || finalLayout.copyrightText.left >= finalLayout.developer.right || finalLayout.copyrightText.bottom <= finalLayout.developer.top || finalLayout.copyrightText.top >= finalLayout.developer.bottom).toBe(true);
  });
}

for (const viewport of [
  { width: 1920, height: 1080, name: 'desktop-fhd' }, { width: 1440, height: 900, name: 'desktop-standard' },
  { width: 1366, height: 768, name: 'desktop-compact' }, { width: 1280, height: 720, name: 'laptop-landscape' },
  { width: 1024, height: 768, name: 'tablet-landscape' }, { width: 844, height: 390, name: 'landscape-phone' }, { width: 740, height: 360, name: 'narrow-landscape-phone' },
]) {
  test(`pause menu fits ${viewport.name}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport); await openPause(page);
    await page.waitForTimeout(250);
    const layout = await page.getByTestId('pause-panel').evaluate((panel) => {
      const actions = panel.querySelector<HTMLElement>('[data-testid="pause-menu-actions"]')!;
      const rect = actions.getBoundingClientRect(); const buttons = [...actions.querySelectorAll<HTMLElement>('button')].map((button) => button.getBoundingClientRect());
      const title = panel.querySelector<HTMLElement>('.ui-art-panel__title')!.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
    const icons = [...actions.querySelectorAll<HTMLElement>('.ol-button__icon')].map((icon) => icon.getBoundingClientRect());
      return { rect, buttons, title, panelRect, icons, width: innerWidth, height: innerHeight };
    });
    expect(layout.buttons).toHaveLength(3);
    expect(layout.panelRect.left).toBeGreaterThanOrEqual(0); expect(layout.panelRect.right).toBeLessThanOrEqual(layout.width);
    expect(layout.panelRect.top).toBeGreaterThanOrEqual(0); expect(layout.panelRect.bottom).toBeLessThanOrEqual(layout.height);
    expect(layout.title.left).toBeGreaterThanOrEqual(layout.panelRect.left); expect(layout.title.right).toBeLessThanOrEqual(layout.panelRect.right);
    expect(layout.title.top).toBeGreaterThanOrEqual(layout.panelRect.top); expect(layout.title.bottom).toBeLessThanOrEqual(layout.panelRect.bottom);
    expect(layout.buttons.every((button) => button.height >= 48 && button.top >= 0 && button.bottom <= layout.height)).toBe(true);
    expect(layout.buttons.every((button, index) => index === 0 || button.top > layout.buttons[index - 1]!.bottom)).toBe(true);
    expect(layout.icons.every((icon, index) => { const button = layout.buttons[index]!; return icon.left >= button.left && icon.right <= button.right && icon.top >= button.top && icon.bottom <= button.bottom; })).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${viewport.name}-pause-menu.png`) });
  });
}
