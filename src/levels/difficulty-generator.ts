export type DifficultyBand = 'intro' | 'variation' | 'advanced' | 'expert';
export type PairDistribution = 'quad' | 'mixed' | 'pairs';
export type PairGroupSize = 2 | 4;

export interface DifficultyProfile {
  tileCount: number;
  uniqueTileTypes: number;
  pairDistribution: PairDistribution;
  pairGroupSizes: readonly PairGroupSize[];
  adjacencyBias: number;
  durationSeconds: number;
  freeHints: number;
  freeShuffles: number;
  difficultyBand: DifficultyBand;
}

const SMALL_TARGETS = [24, 28, 32, 36, 36, 40, 40, 44, 44, 44, 44, 44] as const;
const TALL_TARGETS = [24, 28, 32, 36, 40, 40, 44, 44, 48, 48, 48, 48] as const;
// Desktop keeps its frozen presentation population; only its pair inventory
// evolves through the shared model.
const DESKTOP_TARGETS = [24, 32, 40, 48, 56, 64, 72, 80, 88, 96] as const;
const MAX_DISTINCT_ICONS = 24;

/** A deterministic integer mixer, shared only by the numeric difficulty stream. */
export function difficultyHash(stageNumber: number, seed: number): number {
  let value = (Math.trunc(stageNumber) ^ Math.trunc(seed)) >>> 0;
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  value = Math.imul(value ^ value >>> 16, 0x45d9f3b);
  return (value ^ value >>> 16) >>> 0;
}

function bandFor(stage: number): DifficultyBand {
  if (stage <= 4) return 'intro';
  if (stage <= 8) return 'variation';
  if (stage <= 12) return 'advanced';
  return 'expert';
}

function targetFor(stage: number, capacity: number, seed: number, progressionCapacity: number): number {
  if (progressionCapacity > 50) {
    if (stage <= DESKTOP_TARGETS.length) return Math.min(capacity, DESKTOP_TARGETS[stage - 1]!);
    return Math.min(capacity, [80, 84, 88, 92, 96][difficultyHash(stage, seed) % 5]!);
  }
  const targets = progressionCapacity <= 44 ? SMALL_TARGETS : TALL_TARGETS;
  if (stage <= targets.length) return Math.min(capacity, targets[stage - 1]!);
  if (capacity <= 44) return Math.min(capacity, [42, 44, 44, 44][difficultyHash(stage, seed) % 4]!);
  if (capacity <= 50) return Math.min(capacity, [46, 48, 50, 48][difficultyHash(stage, seed) % 4]!);
  return Math.min(capacity, [46, 48, 50, 48][difficultyHash(stage, seed) % 4]!);
}

function distributionFor(total: number, distribution: PairDistribution): PairGroupSize[] {
  if (total % 2 !== 0) throw new Error('Difficulty occupancy must be even');
  if (distribution === 'quad') return Array.from({ length: total / 4 }, () => 4);
  let groups: PairGroupSize[];
  if (distribution === 'mixed') {
    const quads = Math.floor(total / 8);
    groups = [...Array<PairGroupSize>(quads).fill(4), ...Array<PairGroupSize>((total - quads * 4) / 2).fill(2)];
  } else {
    groups = Array<PairGroupSize>(total / 2).fill(2);
  }
  // A 50-tile board has 25 pairs, while the approved icon manifest has 24
  // distinct assets. Merge deterministic pairs into a four-copy group as needed.
  while (groups.length > MAX_DISTINCT_ICONS) {
    const first = groups.indexOf(2);
    const second = groups.indexOf(2, first + 1);
    if (first < 0 || second < 0) throw new Error('Unable to normalize pair distribution');
    groups.splice(second, 1); groups[first] = 4;
  }
  return groups;
}

export function getDifficultyProfile(stageNumber: number, seed: number, capacity = 96, progressionCapacity = capacity): DifficultyProfile {
  const stage = Math.max(1, Math.floor(stageNumber));
  const difficultyBand = bandFor(stage);
  const pairDistribution: PairDistribution = difficultyBand === 'intro' ? 'quad' : difficultyBand === 'variation' ? 'mixed' : 'pairs';
  const tileCount = targetFor(stage, Math.max(24, capacity - capacity % 2), seed, progressionCapacity);
  const pairGroupSizes = distributionFor(tileCount, pairDistribution);
  const pressure = Math.min(1, (stage - 1) / 20);
  const complexityAllowance = difficultyBand === 'variation' ? 8 : difficultyBand === 'advanced' ? 14 : difficultyBand === 'expert' ? 18 : 0;
  const durationSeconds = Math.max(105, Math.round(150 - pressure * 42 + tileCount * 1.5 + complexityAllowance));
  return {
    tileCount, uniqueTileTypes: pairGroupSizes.length, pairDistribution, pairGroupSizes,
    adjacencyBias: Math.max(.12, .92 - pressure * .68), durationSeconds,
    freeHints: difficultyBand === 'intro' ? 2 : difficultyBand === 'variation' ? 2 : 1,
    freeShuffles: difficultyBand === 'intro' ? 2 : difficultyBand === 'variation' ? 1 : 1,
    difficultyBand,
  };
}

export function getIntroDifficultyProfiles(): readonly DifficultyProfile[] {
  return [1, 2, 3, 4].map((stage) => getDifficultyProfile(stage, 0x51f15e));
}
