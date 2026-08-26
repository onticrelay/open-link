import { describe, expect, it } from 'vitest';
import { mobileResponsiveMetrics } from '../src/ui/mobile-responsive-layout';

describe('mobile responsive landscape metrics', () => {
  it('grows continuously with available height while preserving board priority', () => {
    const compact = mobileResponsiveMetrics(725, 338);
    const normal = mobileResponsiveMetrics(844, 390);
    const roomy = mobileResponsiveMetrics(960, 460);
    expect(compact.density).toBe('compact');
    expect(normal.density).toBe('normal');
    expect(roomy.density).toBe('roomy');
    expect(compact.buttonHeight).toBeGreaterThanOrEqual(44);
    expect(normal.buttonHeight).toBeGreaterThan(compact.buttonHeight);
    expect(roomy.hudHeight).toBeGreaterThan(compact.hudHeight);
    expect(roomy.toolbarHeight).toBeGreaterThan(compact.toolbarHeight);
    for (const metrics of [compact, normal, roomy]) {
      expect(metrics.boardAvailableHeight).toBe(metrics.safeHeight - metrics.hudHeight - metrics.toolbarHeight - metrics.gameplayGap * 2);
      expect(metrics.dialogMaxHeight).toBeLessThan(metrics.safeHeight);
      expect(metrics.dialogMaxWidth).toBeLessThan(metrics.safeWidth);
      expect(metrics.settingsRowHeight).toBeGreaterThanOrEqual(44);
      expect(metrics.toolbarHeight).toBeGreaterThanOrEqual(44);
      expect(metrics.toolbarVisualHeight).toBeLessThan(metrics.toolbarHeight);
      expect(metrics.startButtonVisualHeight).toBeLessThan(metrics.startButtonHeight);
      expect(metrics.startLogoMaxWidth).toBeGreaterThan(metrics.startButtonWidth);
      expect(metrics.pausePanelWidth).toBeLessThan(metrics.settingsPanelWidth);
      expect(metrics.resultPanelWidth).toBeLessThan(metrics.settingsPanelWidth);
      expect(metrics.developerPanelWidth).toBeLessThan(metrics.safeWidth * .56);
      expect(metrics.developerPanelMaxHeight).toBeLessThan(metrics.safeHeight * .83);
    }
  });

  it('reserves deliberate HUD, board, and bottom-control zones', () => {
    const compact = mobileResponsiveMetrics(666, 307);
    expect(compact.hudHeight).toBeGreaterThanOrEqual(30);
    expect(compact.toolbarHeight).toBeGreaterThanOrEqual(48);
    expect(compact.gameplayGap).toBeGreaterThanOrEqual(6);
    expect(compact.boardAvailableHeight).toBeGreaterThanOrEqual(200);
    expect(compact.boardAvailableHeight).toBeLessThanOrEqual(220);
    expect(compact.pausePanelWidth).toBeLessThan(compact.safeWidth * .6);
    expect(compact.settingsPanelWidth).toBeLessThan(compact.safeWidth * .7);
  });

  it('uses geometry rather than enumerated device resolutions', () => {
    const a = mobileResponsiveMetrics(731, 341);
    const b = mobileResponsiveMetrics(732, 342);
    expect(b.boardAvailableWidth).toBeGreaterThan(a.boardAvailableWidth);
    expect(b.boardAvailableHeight).toBeGreaterThanOrEqual(a.boardAvailableHeight);
  });
});

describe('mobile responsive portrait metrics', () => {
  it('compacts modal content from usable artwork width, not a device identity', () => {
    expect(mobileResponsiveMetrics(338, 753).modalContentDensity).toBe('compact');
    expect(mobileResponsiveMetrics(360, 640).modalContentDensity).toBe('compact');
    expect(mobileResponsiveMetrics(412, 915).modalContentDensity).toBe('normal');
    expect(mobileResponsiveMetrics(448, 997).modalContentDensity).toBe('normal');
  });

  it('reserves stable HUD, board, and bottom-control zones', () => {
    for (const [width, height] of [[360, 720], [390, 844], [412, 915]] as const) {
      const metrics = mobileResponsiveMetrics(width, height);
      expect(metrics.hudHeight).toBeGreaterThanOrEqual(72);
      expect(metrics.hudHeight).toBeLessThanOrEqual(88);
      expect(metrics.toolbarHeight).toBeGreaterThanOrEqual(78);
      expect(metrics.toolbarHeight).toBeLessThanOrEqual(92);
      expect(metrics.boardAvailableHeight).toBeGreaterThan(height * .68);
      expect(metrics.boardAvailableWidth).toBeLessThan(width);
      expect(metrics.toolbarVisualHeight).toBeLessThan(metrics.toolbarHeight);
    }
  });
});
