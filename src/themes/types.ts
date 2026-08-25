/**
 * Presentation-only settings for a World background. The renderer owns how
 * these settings become DOM layers, so game and board code remain unaware of
 * World artwork.
 */
export interface WorldBackground {
  /** Public asset path, relative to the application root. */
  readonly image: string;
  /** Keeps the artwork composition centered when it covers the viewport. */
  readonly position?: string;
  /** A cached, layered depth-of-field profile for the background only. */
  readonly blur?: {
    readonly topPx: number;
    readonly upperMiddlePx: number;
    readonly boardAreaPx: number;
  };
  /** Optional low-opacity color wash that unifies the World palette. */
  readonly overlay?: {
    readonly color: string;
    readonly opacity: number;
  };
}

export interface ThemeManifest {
  readonly id: string;
  readonly displayName: string;
  readonly assetPath: string;
  readonly tileIds: readonly string[];
  readonly icon: string;
  readonly imagePath?: (tileId: string) => string;
  readonly background?: WorldBackground;
  readonly preview?: string;
  readonly music?: string;
  readonly ambient?: string;
  readonly accentColor?: `#${string}`;
  readonly loadingQuote?: string;
}

export const defaultTileImagePath = (tileId: string): string => `${tileId}/tile.png`;

export function tileImagePath(theme: ThemeManifest, tileId: string): string {
  return theme.imagePath?.(tileId) ?? defaultTileImagePath(tileId);
}
