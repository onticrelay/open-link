import type { LevelDefinition } from '../levels/level-types';
import type { LevelLayoutId } from '../levels/level-types';
import { getDifficultyProfile } from '../levels/difficulty-generator';
import { mobileResponsiveMetrics } from './mobile-responsive-layout';

export type DeviceProfileId = 'desktop' | 'tablet' | 'mobile';

export interface DeviceGameplayProfile {
  readonly id: DeviceProfileId;
  readonly boardDensity: 'high' | 'medium' | 'low' | 'expanded';
  readonly landscapeRows: number;
  readonly landscapeColumns: number;
  readonly maxTiles: number;
  readonly preferredTileCssPx: number;
}

const MOBILE_TILE_PHYSICAL_MIN = 54;
const ANDROID_APP_TILE_PHYSICAL_MIN = 52;
const MOBILE_TILE_PHYSICAL_MAX = 75;
const MOBILE_BOARD_GAP = 5;
export const ANDROID_PORTRAIT_COLUMNS = 5;
export const ANDROID_PORTRAIT_ROWS = 9;
export const ANDROID_TALL_PORTRAIT_ROWS = 10;
export const ANDROID_PORTRAIT_MAX_TILES = 44;
export const ANDROID_TALL_PORTRAIT_MAX_TILES = 50;
const ANDROID_TALL_PORTRAIT_MIN_TILE_SIZE = 48;
const ANDROID_TALL_PORTRAIT_MIN_CLEARANCE = 5;
const ANDROID_TALL_PORTRAIT_HUD_HEIGHT = 64;
const ANDROID_TALL_PORTRAIT_ZONE_GAP = 5;
const ANDROID_TALL_PORTRAIT_ROW_GAP = 3;
const ANDROID_PORTRAIT_STAGE_PADDING_MIN = 6;
const ANDROID_PORTRAIT_STAGE_PADDING_MAX = 10;
const ANDROID_PORTRAIT_STAGE_PADDING_VIEWPORT_RATIO = .015;
const CAPABILITY_EPSILON = .05;

export const DEVICE_GAMEPLAY_PROFILES: Readonly<Record<DeviceProfileId, DeviceGameplayProfile>> = {
  desktop: { id: 'desktop', boardDensity: 'high', landscapeRows: 8, landscapeColumns: 15, maxTiles: 96, preferredTileCssPx: 64 },
  tablet: { id: 'tablet', boardDensity: 'medium', landscapeRows: 6, landscapeColumns: 8, maxTiles: 48, preferredTileCssPx: 64 },
  mobile: { id: 'mobile', boardDensity: 'low', landscapeRows: 4, landscapeColumns: 8, maxTiles: 32, preferredTileCssPx: 60 },
};

export interface MobileGridSelection { readonly rows: number; readonly columns: number; readonly capacity: number; readonly tilePhysicalPx: number; }

export interface AndroidPortraitTallCapability {
  readonly tileSize: number;
  readonly boardWidth: number;
  readonly boardHeight: number;
  readonly hudClearance: number;
  readonly toolbarClearance: number;
  readonly qualifies: boolean;
}

const clamp = (minimum: number, preferred: number, maximum: number): number => Math.min(maximum, Math.max(minimum, preferred));
const stableCssPixel = (value: number): number => Math.max(0, Math.floor(value * 100) / 100);

/**
 * Mirrors the existing Android portrait 5×10 assembly: Candidate C board
 * width, the tall profile's HUD/toolbar zones, and its three-pixel row gap.
 * It intentionally evaluates capabilities rather than device dimensions.
 */
export function androidPortraitTallCapability(safeWidth: number, safeHeight: number): AndroidPortraitTallCapability {
  const metrics = mobileResponsiveMetrics(safeWidth, safeHeight);
  const stagePadding = clamp(ANDROID_PORTRAIT_STAGE_PADDING_MIN, safeWidth * ANDROID_PORTRAIT_STAGE_PADDING_VIEWPORT_RATIO, ANDROID_PORTRAIT_STAGE_PADDING_MAX);
  const stageWidth = Math.max(0, safeWidth - stagePadding * 2);
  const stageHeight = Math.max(0, safeHeight - ANDROID_TALL_PORTRAIT_HUD_HEIGHT - metrics.toolbarHeight - ANDROID_TALL_PORTRAIT_ZONE_GAP * 2);
  const widthLimitedTile = (stageWidth - MOBILE_BOARD_GAP * (ANDROID_PORTRAIT_COLUMNS - 1)) / ANDROID_PORTRAIT_COLUMNS;
  const candidateCMaxTile = (stageWidth * .98 - MOBILE_BOARD_GAP * (ANDROID_PORTRAIT_COLUMNS - 1)) / ANDROID_PORTRAIT_COLUMNS;
  const heightLimitedTile = (stageHeight - ANDROID_TALL_PORTRAIT_ROW_GAP * (ANDROID_TALL_PORTRAIT_ROWS - 1)) / ANDROID_TALL_PORTRAIT_ROWS;
  const tileSize = stableCssPixel(Math.min(widthLimitedTile, candidateCMaxTile, heightLimitedTile));
  const boardWidth = tileSize * ANDROID_PORTRAIT_COLUMNS + MOBILE_BOARD_GAP * (ANDROID_PORTRAIT_COLUMNS - 1);
  const boardHeight = tileSize * ANDROID_TALL_PORTRAIT_ROWS + ANDROID_TALL_PORTRAIT_ROW_GAP * (ANDROID_TALL_PORTRAIT_ROWS - 1);
  const stageClearance = Math.max(0, (stageHeight - boardHeight) / 2);
  const hudClearance = ANDROID_TALL_PORTRAIT_ZONE_GAP + stageClearance;
  const toolbarClearance = ANDROID_TALL_PORTRAIT_ZONE_GAP + stageClearance;
  const qualifies = tileSize >= ANDROID_TALL_PORTRAIT_MIN_TILE_SIZE - CAPABILITY_EPSILON
    && hudClearance >= ANDROID_TALL_PORTRAIT_MIN_CLEARANCE - CAPABILITY_EPSILON
    && toolbarClearance >= ANDROID_TALL_PORTRAIT_MIN_CLEARANCE - CAPABILITY_EPSILON;
  return { tileSize, boardWidth, boardHeight, hudClearance, toolbarClearance, qualifies };
}

export function selectMobilePortraitGrid(safeWidth: number, safeHeight: number): MobileGridSelection {
  const metrics = mobileResponsiveMetrics(safeWidth, safeHeight);
  const rows = 8;
  const columns = 6;
  const tilePhysicalPx = Math.min(
    64,
    (metrics.boardAvailableWidth - MOBILE_BOARD_GAP * (columns - 1)) / columns,
    (metrics.boardAvailableHeight - MOBILE_BOARD_GAP * (rows - 1)) / rows,
  );
  return { rows, columns, capacity: rows * columns, tilePhysicalPx: Math.max(0, tilePhysicalPx) };
}

export function selectAndroidPortraitGrid(safeWidth: number, safeHeight: number): MobileGridSelection {
  const metrics = mobileResponsiveMetrics(safeWidth, safeHeight);
  const tallCapability = androidPortraitTallCapability(safeWidth, safeHeight);
  const rows = tallCapability.qualifies ? ANDROID_TALL_PORTRAIT_ROWS : ANDROID_PORTRAIT_ROWS;
  const columns = ANDROID_PORTRAIT_COLUMNS;
  const constrainedTileSize = Math.min(
    64,
    (metrics.boardAvailableWidth - MOBILE_BOARD_GAP * (columns - 1)) / columns,
    (metrics.boardAvailableHeight - MOBILE_BOARD_GAP * (rows - 1)) / rows,
  );
  return { rows, columns, capacity: rows * columns, tilePhysicalPx: tallCapability.qualifies ? tallCapability.tileSize : Math.max(0, constrainedTileSize) };
}

export function selectMobileLandscapeGrid(safeWidth: number, safeHeight: number, runtime: 'browser' | 'android-app' = 'browser'): MobileGridSelection {
  const metrics = mobileResponsiveMetrics(safeWidth, safeHeight);
  // CSS grid ultimately snaps these dimensions to the pixel grid. Rounding here
  // avoids a sub-pixel safe-area remainder turning an exact four-row fit into 3.99 rows.
  const boardWidth = Math.round(metrics.boardAvailableWidth);
  const boardHeight = Math.round(metrics.boardAvailableHeight);
  const minimumTile = runtime === 'android-app' ? ANDROID_APP_TILE_PHYSICAL_MIN : MOBILE_TILE_PHYSICAL_MIN;
  const rows = Math.max(1, Math.floor((boardHeight + MOBILE_BOARD_GAP) / (minimumTile + MOBILE_BOARD_GAP)));
  const heightLimitedTile = Math.min(MOBILE_TILE_PHYSICAL_MAX, (boardHeight - MOBILE_BOARD_GAP * (rows - 1)) / rows);
  // Width density is chosen from the comfortable minimum, not from an
  // unnecessarily large height-limited tile. This keeps wide phone boards
  // populated while the final tile remains bounded by both axes.
  const columns = Math.max(1, Math.floor((boardWidth + MOBILE_BOARD_GAP) / (minimumTile + MOBILE_BOARD_GAP)));
  const tilePhysicalPx = Math.min(
    MOBILE_TILE_PHYSICAL_MAX,
    (boardWidth - MOBILE_BOARD_GAP * (columns - 1)) / columns,
    heightLimitedTile,
  );
  return { rows, columns, capacity: Math.floor(rows * columns / 4) * 4, tilePhysicalPx: Math.max(0, tilePhysicalPx) };
}

function mobileLayoutReserve(layout: LevelLayoutId): number {
  if (['compact-rectangle', 'near-full-small-gaps'].includes(layout)) return 0;
  if (['very-light-gap', 'compact-small-gaps', 'corner-gaps', 'side-notches', 'sparse-random-holes', 'random-holes'].includes(layout)) return 4;
  if (['shallow-center-hole', 'center-hole', 'ring', 'diamond-hollow', 'broken-ring'].includes(layout)) return 8;
  return 12;
}

/** The Android mask is a composition, not a bucket to fill. These caps retain
 * the characteristic holes/islands while still allowing the approved density
 * progression to use all compatible coordinates. */
export function androidPortraitLayoutCapacity(layout: LevelLayoutId, canvasCapacity: number): number {
  const tall = canvasCapacity >= ANDROID_TALL_PORTRAIT_MAX_TILES;
  const caps: Partial<Record<LevelLayoutId, number>> = tall
    ? { cross: 40, ring: 40, 'twin-islands': 44, 'diamond-hollow': 44, wave: 48, zigzag: 48, maze: 48, 'four-islands': 48, heart: 44, star: 44, 'random-holes': 48, 'center-hole': 48, 'broken-ring': 48, spiral: 48, 'corner-blocks': 48 }
    : { cross: 36, ring: 40, 'twin-islands': 40, 'diamond-hollow': 44, wave: 44, zigzag: 44, maze: 44, 'four-islands': 44, heart: 40, star: 40, 'random-holes': 44, 'center-hole': 44, 'broken-ring': 44, spiral: 44, 'corner-blocks': 44 };
  return Math.min(canvasCapacity, caps[layout] ?? canvasCapacity);
}

export interface DeviceProfileEnvironment {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly coarsePointer: boolean;
  readonly hoverCapable: boolean;
  readonly runtime?: 'browser' | 'android-app';
}

export function resolveDeviceGameplayProfile(environment: DeviceProfileEnvironment): DeviceGameplayProfile {
  if (!environment.coarsePointer || environment.hoverCapable) return DEVICE_GAMEPLAY_PROFILES.desktop;
  const shortSide = Math.min(environment.viewportWidth, environment.viewportHeight);
  if (shortSide <= 600) {
    if (environment.viewportWidth <= environment.viewportHeight) {
      const grid = environment.runtime === 'android-app'
        ? selectAndroidPortraitGrid(environment.viewportWidth, environment.viewportHeight)
        : selectMobilePortraitGrid(environment.viewportWidth, environment.viewportHeight);
      return {
        id: 'mobile', boardDensity: 'medium', landscapeRows: grid.rows, landscapeColumns: grid.columns,
        maxTiles: environment.runtime === 'android-app'
          ? grid.rows === ANDROID_TALL_PORTRAIT_ROWS ? ANDROID_TALL_PORTRAIT_MAX_TILES : ANDROID_PORTRAIT_MAX_TILES
          : grid.capacity,
        preferredTileCssPx: grid.tilePhysicalPx,
      };
    }
    const grid = selectMobileLandscapeGrid(environment.viewportWidth, environment.viewportHeight, environment.runtime);
    return { id: 'mobile', boardDensity: 'expanded', landscapeRows: grid.rows, landscapeColumns: grid.columns, maxTiles: grid.capacity, preferredTileCssPx: grid.tilePhysicalPx };
  }
  if (shortSide <= 900) return DEVICE_GAMEPLAY_PROFILES.tablet;
  return DEVICE_GAMEPLAY_PROFILES.desktop;
}

/** Keeps stage rules intact while limiting only the presentation density for this session. */
export function levelForDeviceProfile(level: LevelDefinition, profile: DeviceGameplayProfile): LevelDefinition {
  const rawLayoutCapacity = profile.id === 'mobile'
    ? profile.boardDensity === 'expanded'
      ? Math.max(24, profile.maxTiles - mobileLayoutReserve(level.layoutTemplate))
      : profile.maxTiles >= ANDROID_PORTRAIT_MAX_TILES
        ? androidPortraitLayoutCapacity(level.layoutTemplate, profile.maxTiles)
        : profile.maxTiles
    : profile.maxTiles;
  const layoutCapacity = Math.max(24, rawLayoutCapacity - rawLayoutCapacity % 2);
  const resolved = getDifficultyProfile(level.id, level.difficultySeed, layoutCapacity, profile.maxTiles);
  return { ...level, tileCount: resolved.tileCount, uniqueTileTypes: resolved.uniqueTileTypes, pairDistribution: resolved.pairDistribution, pairGroupSizes: resolved.pairGroupSizes, durationSeconds: resolved.durationSeconds, adjacencyBias: resolved.adjacencyBias, freeHints: resolved.freeHints, freeShuffles: resolved.freeShuffles, difficultyBand: resolved.difficultyBand, starThresholds: { twoStarsRemainingSeconds: Math.round(resolved.durationSeconds * .28), threeStarsRemainingSeconds: Math.round(resolved.durationSeconds * .55) } };
}
