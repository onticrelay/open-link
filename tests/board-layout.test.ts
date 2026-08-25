import { describe, expect, it } from 'vitest';
import { ANDROID_PORTRAIT_BOARD_LAYOUT, ANDROID_TALL_PORTRAIT_BOARD_LAYOUT, COPIES_PER_TILE_TYPE, DESKTOP_BOARD_CANDIDATES, DESKTOP_BOARD_CAPACITY, DESKTOP_BOARD_LAYOUT, MOBILE_BOARD_LAYOUT, resolveBoardLayout, TABLET_BOARD_LAYOUT, TOTAL_TILES } from '../src/ui/board-layout';
import { androidPortraitTallCapability, ANDROID_PORTRAIT_MAX_TILES, ANDROID_TALL_PORTRAIT_MAX_TILES, DEVICE_GAMEPLAY_PROFILES, levelForDeviceProfile, resolveDeviceGameplayProfile, selectAndroidPortraitGrid, selectMobileLandscapeGrid, selectMobilePortraitGrid } from '../src/ui/device-gameplay-profile';
import { getStageDefinition } from '../src/levels/level-config';
import { createLayoutPositions } from '../src/levels/layout-templates';

describe('product board layouts', () => {
  it('uses the Phase 21.3.1 8x15 desktop presentation for pointer and hover-capable touch computers', () => {
    expect(DESKTOP_BOARD_LAYOUT).toEqual({ rows: 8, columns: 15 });
    expect(resolveBoardLayout({ viewportWidth: 600, viewportHeight: 900, coarsePointer: false, hoverCapable: true })).toMatchObject(DESKTOP_BOARD_LAYOUT);
  });

  it('exposes both Phase 21.3 Desktop comparison grids without changing active population', () => {
    const base = { viewportWidth: 1920, viewportHeight: 1080, coarsePointer: false, hoverCapable: true };
    expect(resolveBoardLayout({ ...base, desktopBoardCandidate: '8x14' })).toMatchObject(DESKTOP_BOARD_CANDIDATES['8x14']);
    expect(resolveBoardLayout({ ...base, desktopBoardCandidate: '8x15' })).toMatchObject(DESKTOP_BOARD_CANDIDATES['8x15']);
    expect(TOTAL_TILES).toBe(96);
  });

  it('uses 8x6 portrait and geometry-selected landscape boards for touch-first phones', () => {
    expect(MOBILE_BOARD_LAYOUT).toEqual({ rows: 8, columns: 6 });
    expect(resolveBoardLayout({ viewportWidth: 390, viewportHeight: 844, coarsePointer: true, hoverCapable: false })).toEqual({ rows: 8, columns: 6, mode: 'mobile-portrait' });
    const typical = resolveBoardLayout({ viewportWidth: 844, viewportHeight: 390, coarsePointer: true, hoverCapable: false });
    const wide = resolveBoardLayout({ viewportWidth: 915, viewportHeight: 412, coarsePointer: true, hoverCapable: false });
    expect(typical).toMatchObject({ rows: 5, mode: 'mobile-landscape' });
    expect(wide).toMatchObject({ rows: 5, mode: 'mobile-landscape' });
    expect(wide.columns).toBeGreaterThanOrEqual(typical.columns);
    expect(DESKTOP_BOARD_CAPACITY).toBe(120);
    expect(TOTAL_TILES).toBe(96);
    expect(TOTAL_TILES / COPIES_PER_TILE_TYPE).toBe(24);
  });

  it('keeps a readable 8x6 portrait capacity across representative phones', () => {
    for (const [width, height] of [[360, 720], [390, 844], [412, 915]] as const) {
      const grid = selectMobilePortraitGrid(width, height);
      expect(grid).toMatchObject({ rows: 8, columns: 6, capacity: 48 });
      expect(grid.tilePhysicalPx).toBeGreaterThanOrEqual(50);
      expect(grid.tilePhysicalPx).toBeLessThanOrEqual(64);
      const profile = resolveDeviceGameplayProfile({ viewportWidth: width, viewportHeight: height, coarsePointer: true, hoverCapable: false, runtime: 'browser' });
      expect(profile).toMatchObject({ id: 'mobile', maxTiles: 48 });
    }
  });

  it('keeps Android portrait constrained at 5x9 when the existing tall assembly misses its tile capability', () => {
    const grid = selectAndroidPortraitGrid(360, 640);
    expect(grid).toMatchObject({ rows: 9, columns: 5, capacity: 45 });
    expect(androidPortraitTallCapability(360, 640)).toMatchObject({ tileSize: 46.1, qualifies: false });
    const profile = resolveDeviceGameplayProfile({ viewportWidth: 360, viewportHeight: 640, coarsePointer: true, hoverCapable: false, runtime: 'android-app' });
    expect(profile).toMatchObject({ id: 'mobile', maxTiles: ANDROID_PORTRAIT_MAX_TILES });
    expect(resolveBoardLayout({ viewportWidth: 360, viewportHeight: 640, coarsePointer: true, hoverCapable: false, runtime: 'android-app' })).toEqual({ ...ANDROID_PORTRAIT_BOARD_LAYOUT, mode: 'mobile-portrait' });
  });

  it('uses the 5x10 / 50-tile canvas when the existing tall assembly has adequate tile and zone clearance', () => {
    for (const [width, height] of [[360, 720], [360, 800], [412, 915], [448, 997]] as const) {
      const android = { viewportWidth: width, viewportHeight: height, coarsePointer: true, hoverCapable: false, runtime: 'android-app' as const };
      expect(selectAndroidPortraitGrid(width, height)).toMatchObject({ rows: 10, columns: 5, capacity: 50 });
      expect(resolveDeviceGameplayProfile(android)).toMatchObject({ maxTiles: ANDROID_TALL_PORTRAIT_MAX_TILES });
      expect(resolveBoardLayout(android)).toEqual({ ...ANDROID_TALL_PORTRAIT_BOARD_LAYOUT, mode: 'mobile-portrait' });
    }
    expect(androidPortraitTallCapability(360, 720)).toMatchObject({ tileSize: 54.1, boardHeight: 568, hudClearance: 5, toolbarClearance: 5, qualifies: true });
    expect(androidPortraitTallCapability(279.2157, 693.3334)).toMatchObject({ qualifies: true });
    expect(androidPortraitTallCapability(279.2157, 693.3334).tileSize).toBeCloseTo(48.33, 1);
    expect(resolveBoardLayout({ viewportWidth: 360, viewportHeight: 658, coarsePointer: true, hoverCapable: false, runtime: 'android-app' })).toEqual({ ...ANDROID_PORTRAIT_BOARD_LAYOUT, mode: 'mobile-portrait' });
    expect(resolveBoardLayout({ viewportWidth: 360, viewportHeight: 659, coarsePointer: true, hoverCapable: false, runtime: 'android-app' })).toEqual({ ...ANDROID_TALL_PORTRAIT_BOARD_LAYOUT, mode: 'mobile-portrait' });
    expect(resolveBoardLayout({ viewportWidth: 270, viewportHeight: 900, coarsePointer: true, hoverCapable: false, runtime: 'android-app' })).toEqual({ ...ANDROID_PORTRAIT_BOARD_LAYOUT, mode: 'mobile-portrait' });
    expect(resolveBoardLayout({ viewportWidth: 412, viewportHeight: 915, coarsePointer: true, hoverCapable: false, runtime: 'browser' })).toEqual({ ...MOBILE_BOARD_LAYOUT, mode: 'mobile-portrait' });
  });

  it('keeps tall Android presentation occupancy pair-compatible while enabling fifty tiles', () => {
    const profile = resolveDeviceGameplayProfile({ viewportWidth: 412, viewportHeight: 915, coarsePointer: true, hoverCapable: false, runtime: 'android-app' });
    for (const stage of [5, 6, 7, 10, 11, 12, 25]) {
      const level = levelForDeviceProfile(getStageDefinition(stage, 0), profile);
      expect(level.tileCount % 2).toBe(0);
      expect(level.pairGroupSizes.reduce((sum, count) => sum + count, 0)).toBe(level.tileCount);
    }
  });

  it('uses a medium-density 6x8 tablet board', () => {
    expect(TABLET_BOARD_LAYOUT).toEqual({ rows: 6, columns: 8 });
    expect(resolveBoardLayout({ viewportWidth: 1024, viewportHeight: 768, coarsePointer: true, hoverCapable: false })).toEqual({ rows: 6, columns: 8, mode: 'tablet-landscape' });
  });

  it('caps responsive session density while preserving pair-compatible composition', () => {
    const mature = getStageDefinition(20, 42);
    expect(levelForDeviceProfile(mature, DEVICE_GAMEPLAY_PROFILES.mobile)).toMatchObject({ tileCount: 32, uniqueTileTypes: 16 });
    const compact = resolveDeviceGameplayProfile({ viewportWidth: 844, viewportHeight: 390, coarsePointer: true, hoverCapable: false });
    const expanded = resolveDeviceGameplayProfile({ viewportWidth: 932, viewportHeight: 430, coarsePointer: true, hoverCapable: false });
    expect(levelForDeviceProfile(mature, compact).tileCount).toBeGreaterThanOrEqual(52);
    expect(levelForDeviceProfile(mature, expanded).tileCount).toBeGreaterThanOrEqual(levelForDeviceProfile(mature, compact).tileCount);
    expect(levelForDeviceProfile(mature, DEVICE_GAMEPLAY_PROFILES.tablet)).toMatchObject({ tileCount: 48, uniqueTileTypes: 24 });
    expect(levelForDeviceProfile(mature, DEVICE_GAMEPLAY_PROFILES.desktop)).toEqual(mature);
    expect(resolveDeviceGameplayProfile({ viewportWidth: 844, viewportHeight: 390, coarsePointer: true, hoverCapable: false }).boardDensity).toBe('expanded');
    expect(resolveDeviceGameplayProfile({ viewportWidth: 932, viewportHeight: 430, coarsePointer: true, hoverCapable: false }).boardDensity).toBe('expanded');
    expect(selectMobileLandscapeGrid(844, 390)).toMatchObject({ rows: 5 });
    expect(selectMobileLandscapeGrid(915, 412).columns).toBeGreaterThanOrEqual(selectMobileLandscapeGrid(844, 390).columns);
    expect(selectMobileLandscapeGrid(932, 430).columns).toBeGreaterThanOrEqual(selectMobileLandscapeGrid(915, 412).columns);
    expect(selectMobileLandscapeGrid(844, 390).tilePhysicalPx).toBeGreaterThanOrEqual(54);
    expect(selectMobileLandscapeGrid(725, 338)).toMatchObject({ rows: 4 });
    expect(selectMobileLandscapeGrid(725, 338).tilePhysicalPx).toBeGreaterThanOrEqual(54);
  });

  it('keeps the legacy Android landscape selector geometry-driven and touchable', () => {
    const a52s = selectMobileLandscapeGrid(666, 307, 'android-app');
    const pixel = selectMobileLandscapeGrid(834, 380, 'android-app');
    expect(a52s.rows).toBeGreaterThanOrEqual(3);
    expect(a52s.columns).toBe(11);
    expect(a52s.capacity % 4).toBe(0);
    expect(a52s.tilePhysicalPx).toBeGreaterThanOrEqual(52);
    expect(a52s.tilePhysicalPx).toBeLessThanOrEqual(68);
    expect(selectMobileLandscapeGrid(665.725, 306.824, 'android-app')).toMatchObject({ rows: a52s.rows, columns: 11 });
    expect(pixel.rows).toBeGreaterThanOrEqual(a52s.rows);
    expect(pixel.columns).toBeGreaterThan(a52s.columns);
    const browser = selectMobileLandscapeGrid(666, 307, 'browser');
    expect(browser.rows).toBeGreaterThanOrEqual(a52s.rows);
    expect(browser.tilePhysicalPx).toBeGreaterThanOrEqual(54);
  });

  it('projects deterministic mobile stages onto varied readable masks', () => {
    const profile = resolveDeviceGameplayProfile({ viewportWidth: 932, viewportHeight: 430, coarsePointer: true, hoverCapable: false });
    const stages = Array.from({ length: 18 }, (_, index) => levelForDeviceProfile(getStageDefinition(index + 3, 5370206), profile));
    const signatures = stages.map((level) => {
      const positions = createLayoutPositions(level.layoutTemplate, profile.landscapeRows, profile.landscapeColumns, level.tileCount, () => .5);
      const rows = Array.from({ length: profile.landscapeRows }, (_, row) => positions.filter((point) => point.row === row).length);
      expect(level.tileCount % 2).toBe(0); expect(positions).toHaveLength(level.tileCount);
      return `${level.layoutTemplate}:${rows.join(',')}`;
    });
    expect(new Set(stages.map((level) => level.layoutTemplate)).size).toBeGreaterThan(8);
    expect(new Set(signatures).size).toBeGreaterThan(8);
    expect(stages.some((level) => level.tileCount < profile.maxTiles)).toBe(true);
  });

  it('expands actual mobile occupied columns without changing the standard projection', () => {
    const standard = createLayoutPositions('compact-rectangle', 5, 14, 40, () => .5);
    const mobile = createLayoutPositions('compact-rectangle', 5, 14, 40, () => .5, 'mobile-wide');
    expect(Math.min(...standard.map(({ col }) => col))).toBeGreaterThan(0);
    expect(Math.max(...standard.map(({ col }) => col))).toBeLessThan(13);
    expect(Math.min(...mobile.map(({ col }) => col))).toBe(0);
    expect(Math.max(...mobile.map(({ col }) => col))).toBe(13);
    expect(new Set(mobile.map(({ row, col }) => `${row}:${col}`)).size).toBe(40);
    expect(createLayoutPositions('compact-rectangle', 5, 14, 40, () => .5)).toEqual(standard);
  });

  it('keeps every seeded mobile strategy full-width and collision-free', () => {
    for (const layout of [...new Set(Array.from({ length: 25 }, (_, index) => getStageDefinition(index + 3, 5370206).layoutTemplate))]) {
      const positions = createLayoutPositions(layout, 5, 15, 48, () => .5, 'mobile-wide');
      expect(Math.min(...positions.map(({ col }) => col), 15)).toBe(0);
      expect(Math.max(...positions.map(({ col }) => col), 0)).toBe(14);
      expect(new Set(positions.map(({ row, col }) => `${row}:${col}`)).size).toBe(48);
    }
  });
});
