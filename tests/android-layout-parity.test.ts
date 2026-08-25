import { describe, expect, it } from 'vitest';
import { findAvailableMatch } from '../src/core/matches';
import { ANDROID_PORTRAIT_MAX_TILES, levelForDeviceProfile, DEVICE_GAMEPLAY_PROFILES } from '../src/ui/device-gameplay-profile';
import { getStageDefinition } from '../src/levels/level-config';
import { generateLevelBoard } from '../src/levels/level-generator';

const tileIds = Array.from({ length: 24 }, (_, index) => `tile-${index}`);
const seeded = (seed: number): (() => number) => {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
};

describe('Android portrait layout parity boundaries', () => {
  it('shares stage scheduling and mask templates with Desktop before presentation density is applied', () => {
    for (const stage of [1, 3, 6, 13, 26, 52]) {
      const shared = getStageDefinition(stage, 5370206);
      const androidPresentation = levelForDeviceProfile(shared, { ...DEVICE_GAMEPLAY_PROFILES.mobile, maxTiles: 40 });
      expect(androidPresentation.id).toBe(shared.id);
      expect(androidPresentation.layoutTemplate).toBe(shared.layoutTemplate);
      expect(androidPresentation.difficultyBand).toBe(shared.difficultyBand);
      expect(androidPresentation.durationSeconds).toBeGreaterThan(0);
      expect(androidPresentation.freeHints).toBeGreaterThan(0);
      expect(androidPresentation.freeShuffles).toBeGreaterThan(0);
      expect(androidPresentation.tileCount).toBeLessThanOrEqual(shared.tileCount);
    }
  });

  it('uses the same generator and solvability guarantee when given the same shared input', () => {
    const shared = getStageDefinition(13, 5370206);
    const desktopBoard = generateLevelBoard(shared, tileIds, 8, 12, seeded(41));
    const androidEquivalent = generateLevelBoard(shared, tileIds, 8, 12, seeded(41));
    expect(androidEquivalent).toEqual(desktopBoard);
    expect(findAvailableMatch(androidEquivalent)).not.toBeNull();
  });

  it('keeps the Android presentation cap structural, paired, and playable across sampled layouts', () => {
    for (const stage of [3, 4, 8, 15, 26, 39]) {
      const shared = getStageDefinition(stage, 5370206);
      const android = levelForDeviceProfile(shared, { ...DEVICE_GAMEPLAY_PROFILES.mobile, maxTiles: 40 });
      const board = generateLevelBoard(android, tileIds, 8, 5, seeded(stage));
      const active = board.flat().filter((tile): tile is string => Boolean(tile));
      expect(active).toHaveLength(android.tileCount);
      expect(active.length % 2).toBe(0);
      expect(findAvailableMatch(board)).not.toBeNull();
    }
  });

  it('keeps Android portrait masks in their full 5x9 coordinate canvas without compacting sparse silhouettes', () => {
    for (const stage of [5, 6, 7, 8, 12, 25]) {
      const shared = getStageDefinition(stage, 5370206);
      const android = levelForDeviceProfile(shared, { ...DEVICE_GAMEPLAY_PROFILES.mobile, maxTiles: ANDROID_PORTRAIT_MAX_TILES });
      const board = generateLevelBoard(android, tileIds, 9, 5, seeded(stage));
      const active = board.flat().filter((tile): tile is string => Boolean(tile));
      expect(active).toHaveLength(android.tileCount);
      expect(active.length).toBeLessThanOrEqual(45);
      expect(active.length % 2).toBe(0);
      expect(findAvailableMatch(board)).not.toBeNull();
    }
  });
});
