import type { LevelLayoutId } from './level-types';

export const RARE_LAYOUT_POOL = ['heart', 'star'] as const satisfies readonly LevelLayoutId[];
export const COMMON_LAYOUT_POOL = ['compact-rectangle', 'very-light-gap', 'compact-small-gaps', 'shallow-center-hole', 'near-full-small-gaps', 'corner-gaps', 'side-notches', 'sparse-random-holes', 'center-hole', 'cross', 'twin-islands', 'ring', 'stepped', 'diamond-hollow', 'cross-large', 'four-islands', 'wave', 'zigzag', 'maze', 'spiral', 'broken-ring', 'corner-blocks', 'random-holes'] as const satisfies readonly LevelLayoutId[];
export const LAYOUT_POOL: readonly LevelLayoutId[] = [...COMMON_LAYOUT_POOL, ...RARE_LAYOUT_POOL];
const RARE_INTERVAL = 13;

export type LayoutVisualFamily = 'rectangle' | 'holes' | 'notched' | 'cross' | 'split' | 'ring' | 'stepped' | 'diamond' | 'islands' | 'wave' | 'zigzag' | 'maze' | 'spiral' | 'heart' | 'star';
export type LayoutComplexityTier = 'simple' | 'moderate' | 'complex' | 'rare';

const LAYOUT_VISUAL_FAMILIES: Readonly<Record<LevelLayoutId, LayoutVisualFamily>> = {
  'compact-rectangle': 'rectangle', 'very-light-gap': 'holes', 'compact-small-gaps': 'holes', 'shallow-center-hole': 'holes', 'near-full-small-gaps': 'holes',
  'corner-gaps': 'notched', 'side-notches': 'notched', 'sparse-random-holes': 'holes', 'center-hole': 'holes', cross: 'cross', 'twin-islands': 'split', ring: 'ring', stepped: 'stepped',
  heart: 'heart', star: 'star', 'diamond-hollow': 'diamond', 'cross-large': 'cross', 'four-islands': 'islands', wave: 'wave', zigzag: 'zigzag', maze: 'maze', spiral: 'spiral', 'broken-ring': 'ring', 'corner-blocks': 'islands', 'random-holes': 'holes',
};

const LAYOUT_COMPLEXITY: Readonly<Record<LevelLayoutId, LayoutComplexityTier>> = {
  'compact-rectangle': 'simple', 'very-light-gap': 'simple', 'compact-small-gaps': 'simple', 'shallow-center-hole': 'simple', 'near-full-small-gaps': 'simple',
  'corner-gaps': 'moderate', 'side-notches': 'moderate', 'sparse-random-holes': 'moderate', 'center-hole': 'moderate', cross: 'moderate', stepped: 'moderate', 'diamond-hollow': 'moderate', 'cross-large': 'moderate', wave: 'moderate', zigzag: 'moderate',
  'twin-islands': 'complex', ring: 'complex', 'four-islands': 'complex', maze: 'complex', spiral: 'complex', 'broken-ring': 'complex', 'corner-blocks': 'complex', 'random-holes': 'complex',
  heart: 'rare', star: 'rare',
};

const EXPERT_COMMON_POOL = COMMON_LAYOUT_POOL.filter((layout) => LAYOUT_COMPLEXITY[layout] === 'moderate' || LAYOUT_COMPLEXITY[layout] === 'complex');

/** Stages 1–4 teach the familiar field; Stage 5 deliberately reveals that
 * occupied coordinates themselves are a gameplay feature. */
const EARLY_STAGE_LAYOUTS: Readonly<Record<number, LevelLayoutId>> = {
  1: 'compact-rectangle', 2: 'compact-rectangle', 3: 'near-full-small-gaps', 4: 'compact-small-gaps',
  5: 'cross', 6: 'ring', 7: 'twin-islands', 8: 'diamond-hollow', 9: 'wave', 10: 'zigzag', 11: 'maze', 12: 'four-islands',
};

export function layoutVisualFamily(layout: LevelLayoutId): LayoutVisualFamily { return LAYOUT_VISUAL_FAMILIES[layout]; }
export function layoutComplexityTier(layout: LevelLayoutId): LayoutComplexityTier { return LAYOUT_COMPLEXITY[layout]; }

export function isRareLayout(layout: LevelLayoutId): boolean { return (RARE_LAYOUT_POOL as readonly LevelLayoutId[]).includes(layout); }

/**
 * Deterministic scheduling keeps a saved stage visually stable: common layouts rotate evenly,
 * while one rare silhouette appears every thirteen rounds (7.7%) without adjacent repeats.
 */
export function selectLayout(stageNumber: number): LevelLayoutId {
  const stage = Math.max(1, Math.floor(stageNumber));
  const early = EARLY_STAGE_LAYOUTS[stage];
  if (early) return early;
  const round = Math.max(0, stage - 3);
  if (round % RARE_INTERVAL === RARE_INTERVAL - 1) return RARE_LAYOUT_POOL[Math.floor(round / RARE_INTERVAL) % RARE_LAYOUT_POOL.length]!;
  const commonRound = round - Math.floor((round + 1) / RARE_INTERVAL);
  // The authored Stage 1–12 sequence teaches the board vocabulary. From Stage
  // 13 onward, keep deterministic rotation but exclude the introductory masks.
  const selected = stage >= 13
    ? EXPERT_COMMON_POOL[commonRound % EXPERT_COMMON_POOL.length]!
    : COMMON_LAYOUT_POOL[commonRound % COMMON_LAYOUT_POOL.length]!;
  // Preserve deterministic variety across the authored/expert boundary and
  // after rare stages without adding randomness to saved progression.
  if (stage > 1 && selected === selectLayout(stage - 1)) return EXPERT_COMMON_POOL[(commonRound + 1) % EXPERT_COMMON_POOL.length]!;
  return selected;
}
