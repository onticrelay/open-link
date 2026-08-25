import { expect, test } from '@playwright/test';
import { disableImmersiveApis } from './helpers';

async function startGame(page: import('@playwright/test').Page): Promise<void> {
  await disableImmersiveApis(page);
  await page.goto('./');
  await page.getByTestId('play-button').click();
  await expect(page.locator('.tile')).not.toHaveCount(0);
}

const contained = (outer: DOMRect, inner: DOMRect): boolean => inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
const overlapArea = (first: DOMRect, second: DOMRect): number => Math.max(0, Math.min(first.right, second.right) - Math.max(first.left, second.left)) * Math.max(0, Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top));

const shadowVariants = {
  current: { color: 'rgb(70 45 25 / .62)', transform: 'translate(0, 2px)' },
  b: { color: 'rgb(70 45 25 / .82)', transform: 'translate(1.5px, 2.5px)' },
  c: { color: '#5b351f', transform: 'translate(2px, 3px)' },
} as const;

async function captureShadowVariant(page: import('@playwright/test').Page, testInfo: import('@playwright/test').TestInfo, name: keyof typeof shadowVariants | 'final'): Promise<void> {
  const variant = name === 'final' ? shadowVariants.b : shadowVariants[name];
  await page.addStyleTag({ content: `.ui-toolbar .ol-button__icon::before { background:${variant.color} !important; transform:${variant.transform} !important; }` });
  await page.locator('.ui-toolbar').screenshot({ path: testInfo.outputPath(`icon-shadow-${name}-closeup.png`) });
  await page.locator('.ui-toolbar').evaluate((toolbar) => toolbar.ownerDocument.querySelector('style:last-of-type')?.remove());
}

async function captureShadowComparison(page: import('@playwright/test').Page, testInfo: import('@playwright/test').TestInfo): Promise<void> {
  await page.locator('.ui-toolbar').evaluate((toolbar) => {
    const document = toolbar.ownerDocument;
    const comparison = document.createElement('section');
    comparison.id = 'icon-shadow-forensic-comparison';
    comparison.innerHTML = `<style>
      #icon-shadow-forensic-comparison { display:grid; grid-template-columns:repeat(4, max-content); gap:12px; padding:14px; background:#593923; }
      #icon-shadow-forensic-comparison .shadow-panel { display:grid; gap:6px; justify-items:center; color:#fff7df; font:800 14px/1 system-ui; }
      #icon-shadow-forensic-comparison .variant-current .ol-button__icon::before { background:rgb(70 45 25 / .62); transform:translate(0, 2px); }
      #icon-shadow-forensic-comparison .variant-b .ol-button__icon::before, #icon-shadow-forensic-comparison .variant-final .ol-button__icon::before { background:rgb(70 45 25 / .82); transform:translate(1.5px, 2.5px); }
      #icon-shadow-forensic-comparison .variant-c .ol-button__icon::before { background:#5b351f; transform:translate(2px, 3px); }
    </style>`;
    for (const name of ['Current', 'B', 'C', 'Final']) {
      const panel = document.createElement('div');
      panel.className = `shadow-panel variant-${name.toLowerCase()}`;
      const label = document.createElement('span'); label.textContent = name;
      panel.append(label, toolbar.cloneNode(true)); comparison.append(panel);
    }
    document.body.append(comparison);
  });
  const comparison = page.locator('#icon-shadow-forensic-comparison');
  await comparison.screenshot({ path: testInfo.outputPath('shadow-comparison.png') });
  await comparison.evaluate((element) => element.remove());
}

test('button surfaces use distinct theme colors and toolbar content remains contained', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startGame(page);
  await page.getByTestId('pause-button').click();
  const menuColors = await page.locator('[data-testid="pause-menu-actions"] .ol-button').evaluateAll((buttons) => buttons.map((button) => {
    const surface = button.querySelector<HTMLElement>('.ol-button__surface')!;
    return { className: button.className, buttonBackground: getComputedStyle(button).background, buttonBackgroundImage: getComputedStyle(button).backgroundImage, buttonColor: getComputedStyle(button).color, surfaceBackground: getComputedStyle(surface).backgroundColor, surfaceTag: surface.tagName, svgFill: surface instanceof SVGElement ? getComputedStyle(surface).fill : null };
  }));
  expect(menuColors.map(({ surfaceBackground }) => surfaceBackground)).toEqual(['rgb(111, 159, 53)', 'rgb(63, 120, 171)', 'rgb(216, 123, 38)']);
  expect(menuColors.every(({ surfaceTag, svgFill }) => surfaceTag === 'SPAN' && svgFill === null)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('pause-menu-button-colors.png') });

  await page.getByTestId('resume-button').click();
  const originalGeometry = await page.locator('.ui-toolbar').evaluate((element) => [...element.querySelectorAll<HTMLButtonElement>('.ui-action-button')].map((button) => {
    const icon = button.querySelector<HTMLElement>('.ol-button__icon')!;
    const label = button.querySelector<HTMLElement>('.ol-button__label')!;
    const badge = button.querySelector<HTMLElement>('.ui-control__badge');
    return { button: button.getBoundingClientRect().toJSON(), icon: icon.getBoundingClientRect().toJSON(), label: label.getBoundingClientRect().toJSON(), badge: badge?.getBoundingClientRect().toJSON() ?? null };
  }));
  await captureShadowVariant(page, testInfo, 'current');
  await captureShadowVariant(page, testInfo, 'b');
  await captureShadowVariant(page, testInfo, 'c');
  await captureShadowVariant(page, testInfo, 'final');
  await captureShadowComparison(page, testInfo);
  const toolbar = await page.locator('.ui-toolbar').evaluate((element) => {
    const toolbarRect = element.getBoundingClientRect();
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('.ui-action-button')];
    return {
      toolbar: toolbarRect.toJSON(),
      buttons: buttons.map((button) => {
        const icon = button.querySelector<HTMLElement>('.ol-button__icon')!;
        const label = button.querySelector<HTMLElement>('.ol-button__label')!;
        const badge = button.querySelector<HTMLElement>('.ui-control__badge');
        const iconStyle = getComputedStyle(icon);
        const shadowStyle = getComputedStyle(icon, '::before'); const foregroundStyle = getComputedStyle(icon, '::after');
        return { surfaceBackground: getComputedStyle(button.querySelector<HTMLElement>('.ol-button__surface')!).backgroundImage, button: button.getBoundingClientRect().toJSON(), icon: icon.getBoundingClientRect().toJSON(), iconColor: iconStyle.color, iconBackground: foregroundStyle.backgroundColor, iconShadow: shadowStyle.backgroundColor, iconShadowTransform: shadowStyle.transform, iconOpacity: iconStyle.opacity, iconMask: foregroundStyle.maskImage || foregroundStyle.webkitMaskImage, iconBlendMode: iconStyle.mixBlendMode, label: label.getBoundingClientRect().toJSON(), labelColor: getComputedStyle(label).color, labelClientWidth: label.clientWidth, labelScrollWidth: label.scrollWidth, badge: badge?.getBoundingClientRect().toJSON() ?? null, iconCount: button.querySelectorAll('.ol-button__icon').length, labelCount: button.querySelectorAll('.ol-button__label').length, badgeCount: button.querySelectorAll('.ui-control__badge').length };
      }),
    };
  });
  expect(toolbar.buttons.map(({ surfaceBackground }) => surfaceBackground)).toEqual([
    'linear-gradient(rgb(248, 228, 178), rgb(233, 201, 125))',
    'linear-gradient(rgb(255, 198, 107), rgb(231, 131, 40))',
    'linear-gradient(rgb(146, 216, 123), rgb(87, 169, 88))',
  ]);
  expect(toolbar.buttons.map(({ iconColor, iconBackground, labelColor }) => [iconColor, iconBackground, labelColor])).toEqual([
    ['rgb(255, 247, 223)', 'rgb(255, 247, 223)', 'rgb(255, 247, 223)'],
    ['rgb(255, 247, 223)', 'rgb(255, 247, 223)', 'rgb(255, 247, 223)'],
    ['rgb(255, 247, 223)', 'rgb(255, 247, 223)', 'rgb(255, 247, 223)'],
  ]);
  expect(toolbar.buttons.map(({ iconShadow, iconShadowTransform }) => [iconShadow, iconShadowTransform])).toEqual([
    ['rgba(70, 45, 25, 0.82)', 'matrix(1, 0, 0, 1, 1.5, 2.5)'],
    ['rgba(70, 45, 25, 0.82)', 'matrix(1, 0, 0, 1, 1.5, 2.5)'],
    ['rgba(70, 45, 25, 0.82)', 'matrix(1, 0, 0, 1, 1.5, 2.5)'],
  ]);
  expect(toolbar.buttons).toHaveLength(3);
  for (const item of toolbar.buttons) {
    const button = item.button as DOMRect;
    expect(button.width).toBe(84); expect(button.height).toBe(66);
    expect(contained(toolbar.toolbar as DOMRect, button)).toBe(true);
    expect(contained(button, item.icon as DOMRect)).toBe(true);
    expect(contained(button, item.label as DOMRect)).toBe(true);
    expect(item.labelScrollWidth).toBeLessThanOrEqual(item.labelClientWidth);
    expect(item.iconOpacity).toBe('1'); expect(item.iconBlendMode).toBe('normal'); expect(item.iconMask).not.toBe('none');
    expect(item.iconCount).toBe(1); expect(item.labelCount).toBe(1); expect(item.badgeCount).toBeLessThanOrEqual(1);
    if (item.badge) expect(overlapArea(item.label as DOMRect, item.badge as DOMRect)).toBeLessThanOrEqual(2);
  }
  expect(toolbar.buttons.map((item) => ({ button: item.button, icon: item.icon, label: item.label, badge: item.badge }))).toEqual(originalGeometry);
  await page.screenshot({ path: testInfo.outputPath('hud-full.png') });
  await page.locator('.ui-toolbar').screenshot({ path: testInfo.outputPath('hud-toolbar-closeup.png') });

  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('.ui-toolbar')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('hud-mobile-landscape.png') });
});
