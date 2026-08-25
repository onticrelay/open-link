import { describe, expect, it } from 'vitest';
import { adaptiveStageLayout, desktopFillStageLayout, presentationStageLayout } from '../src/ui/virtual-stage-layout';

describe('1280x720 virtual game stage', () => {
  it.each([
    [844, 390, 390 / 720, 844 / (390 / 720)],
    [932, 430, 430 / 720, 932 / (430 / 720)],
    [915, 412, 412 / 720, 915 / (412 / 720)],
    [1024, 768, 1024 / 1280, 1280],
    [1920, 1080, 1.5, 1280],
    [1600, 720, 1, 1600],
  ])('derives one scale and adaptive logical width for %ix%i', (width, height, scale, logicalWidth) => {
    const layout = adaptiveStageLayout({ width, height, offsetLeft: 0, offsetTop: 0, safeTop: 0, safeRight: 0, safeBottom: 0, safeLeft: 0 });
    expect(layout.scale).toBeCloseTo(scale); expect(layout.logicalWidth).toBeCloseTo(logicalWidth); expect(layout.logicalHeight).toBe(720);
  });

  it('subtracts notch and gesture insets before scaling', () => {
    const layout = adaptiveStageLayout({ width: 844, height: 390, offsetLeft: 0, offsetTop: 0, safeTop: 0, safeRight: 44, safeBottom: 21, safeLeft: 44 });
    expect(layout.scale).toBeCloseTo(369 / 720); expect(layout.logicalWidth * layout.scale).toBeCloseTo(756);
  });

  it('uses physical safe viewport coordinates for the mobile fullscreen presentation', () => {
    const layout = presentationStageLayout({ width: 844, height: 390, offsetLeft: 3, offsetTop: 2, safeTop: 0, safeRight: 44, safeBottom: 21, safeLeft: 44 }, 'mobile-fullscreen');
    expect(layout).toEqual({ safeWidth: 756, safeHeight: 369, logicalWidth: 756, logicalHeight: 369, scale: 1, offsetX: 47, offsetY: 2 });
  });

  it('fills a taller Desktop viewport without changing the established logical width', () => {
    const layout = desktopFillStageLayout({ width: 1440, height: 900, offsetLeft: 0, offsetTop: 0, safeTop: 0, safeRight: 0, safeBottom: 0, safeLeft: 0 });
    expect(layout).toEqual({ safeWidth: 1440, safeHeight: 900, logicalWidth: 1280, logicalHeight: 800, scale: 1.125, offsetX: 0, offsetY: 0 });
  });

  it('fills an ultrawide Desktop viewport without compressing the established logical height', () => {
    const layout = desktopFillStageLayout({ width: 1600, height: 720, offsetLeft: 0, offsetTop: 0, safeTop: 0, safeRight: 0, safeBottom: 0, safeLeft: 0 });
    expect(layout).toEqual({ safeWidth: 1600, safeHeight: 720, logicalWidth: 1600, logicalHeight: 720, scale: 1, offsetX: 0, offsetY: 0 });
  });
});
