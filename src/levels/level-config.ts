import { difficultyHash, getDifficultyProfile, getIntroDifficultyProfiles } from './difficulty-generator';
import { LAYOUT_POOL, selectLayout } from './layout-generator';
import type { LevelDefinition } from './level-types';

const createLevel = (id: number, seed: number): LevelDefinition => {
  const profile = getDifficultyProfile(id, seed);
  return { id, displayNumber: id, rows: 8, columns: 12, tileCount: profile.tileCount, uniqueTileTypes: profile.uniqueTileTypes, pairDistribution: profile.pairDistribution, pairGroupSizes: profile.pairGroupSizes, difficultySeed: seed, layoutTemplate: selectLayout(id), durationSeconds: profile.durationSeconds, adjacencyBias: profile.adjacencyBias, freeHints: profile.freeHints, freeShuffles: profile.freeShuffles, starThresholds: { twoStarsRemainingSeconds: Math.round(profile.durationSeconds * .28), threeStarsRemainingSeconds: Math.round(profile.durationSeconds * .55) }, unlockRequirement: id === 1 ? null : id - 1, difficultyBand: profile.difficultyBand };
};

export const INTRO_STAGES: readonly LevelDefinition[] = getIntroDifficultyProfiles().map((_, index) => createLevel(index + 1, 0x51f15e));
export const MATURE_LAYOUT_POOL = LAYOUT_POOL;
export const stageHash = difficultyHash;
export function nextStageSeed(seed: number, nextStage: number): number { return difficultyHash(nextStage, seed ^ 0x9e3779b9); }

export function getStageDefinition(stageNumber: number, seed: number): LevelDefinition {
  const stage = Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(stageNumber)));
  return createLevel(stage, seed);
}

export const LEVELS = INTRO_STAGES;
export function getLevel(id: number): LevelDefinition | null { return Number.isFinite(id) && id >= 1 ? getStageDefinition(id, 0x51f15e) : null; }
