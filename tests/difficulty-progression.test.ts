import { describe, expect, it } from 'vitest';
import { findAvailableMatch } from '../src/core/matches';
import { getDifficultyProfile } from '../src/levels/difficulty-generator';
import { getStageDefinition } from '../src/levels/level-config';
import { generateLevelBoard } from '../src/levels/level-generator';
import { isRareLayout, layoutComplexityTier } from '../src/levels/layout-generator';
import { createLayoutPositions } from '../src/levels/layout-templates';
import { ANDROID_PORTRAIT_MAX_TILES, ANDROID_TALL_PORTRAIT_MAX_TILES, androidPortraitLayoutCapacity, levelForDeviceProfile, resolveDeviceGameplayProfile } from '../src/ui/device-gameplay-profile';
import { LAYOUT_POOL } from '../src/levels/layout-generator';

const tileIds = Array.from({ length: 24 }, (_, index) => `tile-${index}`);
const seeded = (seed: number) => { let value = seed >>> 0; return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; }; };
const countTiles = (board: ReturnType<typeof generateLevelBoard>) => board.flat().filter((tile): tile is string => Boolean(tile));

describe('Phase 23.17 difficulty progression', () => {
  it('resolves the approved Android occupancy progression without changing canvas capacity', () => {
    const small = resolveDeviceGameplayProfile({ viewportWidth: 360, viewportHeight: 640, coarsePointer: true, hoverCapable: false, runtime: 'android-app' });
    const tall = resolveDeviceGameplayProfile({ viewportWidth: 412, viewportHeight: 915, coarsePointer: true, hoverCapable: false, runtime: 'android-app' });
    expect(small.maxTiles).toBe(ANDROID_PORTRAIT_MAX_TILES); expect(tall.maxTiles).toBe(ANDROID_TALL_PORTRAIT_MAX_TILES);
    expect([1,2,3,4,5,6,7,8,9,10,11,12].map((stage) => levelForDeviceProfile(getStageDefinition(stage, 99), small).tileCount)).toEqual([24,28,32,36,36,40,40,44,44,44,44,44]);
    expect([1,2,3,4,5,6,7,8,9,10,11,12].map((stage) => levelForDeviceProfile(getStageDefinition(stage, 99), tall).tileCount)).toEqual([24,28,32,36,40,40,44,44,48,48,48,48]);
  });

  it('supports quad, mixed, and pair-oriented deterministic groups with no orphan icons', () => {
    for (const [stage, distribution] of [[2, 'quad'], [6, 'mixed'], [10, 'pairs']] as const) {
      const profile = getDifficultyProfile(stage, 41, 50);
      expect(profile.pairDistribution).toBe(distribution);
      expect(profile.pairGroupSizes.reduce((sum, size) => sum + size, 0)).toBe(profile.tileCount);
      expect(profile.pairGroupSizes.every((size) => size === 2 || size === 4)).toBe(true);
      const level = levelForDeviceProfile(getStageDefinition(stage, 41), resolveDeviceGameplayProfile({ viewportWidth: 412, viewportHeight: 915, coarsePointer: true, hoverCapable: false, runtime: 'android-app' }));
      const board = generateLevelBoard(level, tileIds, 10, 5, seeded(stage));
      for (const icon of new Set(countTiles(board))) expect([2, 4]).toContain(countTiles(board).filter((tile) => tile === icon).length);
      expect(findAvailableMatch(board)).not.toBeNull();
    }
  });

  it('proves a full 50-tile 5x10 board, hint opening, and shuffle-safe pair inventory', () => {
    const level = levelForDeviceProfile(getStageDefinition(15, 0x5150), resolveDeviceGameplayProfile({ viewportWidth: 448, viewportHeight: 997, coarsePointer: true, hoverCapable: false, runtime: 'android-app' }));
    const full = { ...level, tileCount: 50, uniqueTileTypes: 24, pairDistribution: 'pairs' as const, pairGroupSizes: [4 as const, ...Array<2>(23).fill(2)] };
    const board = generateLevelBoard(full, tileIds, 10, 5, seeded(33));
    const tiles = countTiles(board);
    expect(tiles).toHaveLength(50); expect(findAvailableMatch(board)).not.toBeNull();
    expect([...new Set(tiles)].every((icon) => [2, 4].includes(tiles.filter((tile) => tile === icon).length))).toBe(true);
  });

  it('keeps Stage 5+ authored variety and uses only moderate/complex/rare layouts in expert stages', () => {
    expect([5,6,7,8,9,10,11,12].map((stage) => getStageDefinition(stage, 1).layoutTemplate)).toEqual(['cross','ring','twin-islands','diamond-hollow','wave','zigzag','maze','four-islands']);
    for (let stage = 13; stage <= 120; stage += 1) {
      const layout = getStageDefinition(stage, 17).layoutTemplate;
      expect(['moderate', 'complex', 'rare']).toContain(layoutComplexityTier(layout));
      if (isRareLayout(layout)) expect(stage).toBeGreaterThanOrEqual(13);
    }
  });

  it('keeps all masks pair-compatible and in bounds at Android capacities', () => {
    for (const [rows, capacity] of [[9, 44], [10, 50]] as const) for (let stage = 1; stage <= 100; stage += 1) {
      const level = getDifficultyProfile(stage, 77, capacity);
      const layout = getStageDefinition(stage, 77).layoutTemplate;
      const positions = createLayoutPositions(layout, rows, 5, level.tileCount, seeded(stage));
      expect(positions).toHaveLength(level.tileCount); expect(level.tileCount % 2).toBe(0);
      expect(positions.every(({ row, col }) => row >= 0 && row < rows && col >= 0 && col < 5)).toBe(true);
    }
  });

  it('audits all shared templates against 5x9 and 5x10 silhouette-preserving occupancy caps', () => {
    for (const layout of LAYOUT_POOL) for (const [rows, canvas] of [[9, 44], [10, 50]] as const) {
      const occupancy = androidPortraitLayoutCapacity(layout, canvas);
      const positions = createLayoutPositions(layout, rows, 5, occupancy, seeded(rows + occupancy));
      expect(occupancy).toBeLessThanOrEqual(canvas); expect(occupancy % 2).toBe(0);
      expect(positions).toHaveLength(occupancy);
      expect(new Set(positions.map(({ row, col }) => `${row}:${col}`)).size).toBe(occupancy);
    }
  });
});
