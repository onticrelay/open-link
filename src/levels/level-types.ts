export type LevelLayoutId = 'compact-rectangle' | 'very-light-gap' | 'compact-small-gaps' | 'shallow-center-hole' | 'near-full-small-gaps' | 'corner-gaps' | 'side-notches' | 'sparse-random-holes' | 'center-hole' | 'cross' | 'twin-islands' | 'ring' | 'stepped' | 'heart' | 'star' | 'diamond-hollow' | 'cross-large' | 'four-islands' | 'wave' | 'zigzag' | 'maze' | 'spiral' | 'broken-ring' | 'corner-blocks' | 'random-holes';

export interface LayoutDifficultyProfile { exposedEdgeFactor: number; openCorridorFactor: number; fragmentationFactor: number; estimatedDifficultyOffset: number; matureOnly: boolean; }

export interface LevelDefinition {
  id: number;
  displayNumber: number;
  rows: 8;
  columns: 12;
  tileCount: number;
  uniqueTileTypes: number;
  pairDistribution: import('./difficulty-generator').PairDistribution;
  pairGroupSizes: readonly import('./difficulty-generator').PairGroupSize[];
  difficultySeed: number;
  layoutTemplate: LevelLayoutId;
  durationSeconds: number;
  adjacencyBias: number;
  freeHints: number;
  freeShuffles: number;
  starThresholds: { twoStarsRemainingSeconds: number; threeStarsRemainingSeconds: number };
  unlockRequirement: number | null;
  difficultyBand?: import('./difficulty-generator').DifficultyBand;
}
