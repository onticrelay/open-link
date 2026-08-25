import { resolveDeviceGameplayProfile, type DeviceProfileEnvironment } from './device-gameplay-profile';
import { selectAndroidPortraitGrid } from './device-gameplay-profile';

export const DESKTOP_BOARD_LAYOUT = { rows: 8, columns: 15 } as const;
export const DESKTOP_BOARD_CANDIDATES = {
  '8x14': { rows: 8, columns: 14 },
  '8x15': { rows: 8, columns: 15 },
} as const;
export const TABLET_BOARD_LAYOUT = { rows: 6, columns: 8 } as const;
/** Candidate C Android portrait canvas. Its 45 cells are logical coordinates,
 * not a promise that every stage occupies all 45 positions. */
export const ANDROID_PORTRAIT_BOARD_LAYOUT = { rows: 9, columns: 5 } as const;
/** Capability-routed production Android portrait canvas for sufficiently tall safe stages. */
export const ANDROID_TALL_PORTRAIT_BOARD_LAYOUT = { rows: 10, columns: 5 } as const;
export const MOBILE_BOARD_LAYOUT = { rows: 8, columns: 6 } as const;
export const MOBILE_COMPACT_LANDSCAPE_LAYOUT = { rows: 4, columns: 9 } as const;
export const MOBILE_EXPANDED_LANDSCAPE_LAYOUT = { rows: 4, columns: 12 } as const;
export const COPIES_PER_TILE_TYPE = 4;
/** Gameplay population stays at 24 four-copy pairs; Desktop may expose empty mask cells. */
export const TOTAL_TILES = 96;
export const DESKTOP_BOARD_CAPACITY = DESKTOP_BOARD_LAYOUT.rows * DESKTOP_BOARD_LAYOUT.columns;
export const MOBILE_MAX_SHORT_SIDE = 600;

export type BoardMode = 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape' | 'desktop-wide';
export type BoardLayout = {
  rows: number;
  columns: number;
  mode: BoardMode;
};

export type DesktopBoardCandidate = keyof typeof DESKTOP_BOARD_CANDIDATES;

export interface BoardLayoutEnvironment extends DeviceProfileEnvironment {
  readonly desktopBoardCandidate?: DesktopBoardCandidate;
}

export function resolveBoardLayout(environment: BoardLayoutEnvironment): BoardLayout {
  const profile = resolveDeviceGameplayProfile(environment);
  if (profile.id === 'desktop') return { ...(environment.desktopBoardCandidate ? DESKTOP_BOARD_CANDIDATES[environment.desktopBoardCandidate] : DESKTOP_BOARD_LAYOUT), mode: 'desktop-wide' };
  const landscape = environment.viewportWidth > environment.viewportHeight;
  if (profile.id === 'mobile' && !landscape) return {
    ...(environment.runtime === 'android-app'
      ? selectAndroidPortraitGrid(environment.viewportWidth, environment.viewportHeight).rows === 10
        ? ANDROID_TALL_PORTRAIT_BOARD_LAYOUT
        : ANDROID_PORTRAIT_BOARD_LAYOUT
      : MOBILE_BOARD_LAYOUT),
    mode: 'mobile-portrait',
  };
  const rows = landscape ? profile.landscapeRows : profile.landscapeColumns;
  const columns = landscape ? profile.landscapeColumns : profile.landscapeRows;
  return { rows, columns, mode: `${profile.id}-${landscape ? 'landscape' : 'portrait'}` };
}
