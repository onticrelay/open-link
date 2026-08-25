import type { Coordinate, GameStatus } from '../core/types';

export type ComponentId = string;
export type CssTokenName = `--${string}`;
export type IconName = string;
export type UiChild = unknown;

export type UiIntent =
  | { type: 'select-tile'; coordinate: Coordinate }
  | { type: 'pause' }
  | { type: 'shuffle-requested' }
  | { type: 'hint-requested' }
  | { type: 'settings-requested' }
  | { type: 'dialog-action'; dialogId: string; actionId: string }
  | { type: 'toast-dismissed'; toastId: string }
  | { type: 'loading-retry' };

export interface ComponentEvent {
  readonly intent: UiIntent;
  readonly source: ComponentId;
}

export interface AssetRef {
  readonly id: string;
  readonly url: string;
  readonly alt: '';
}

export interface ThemeBadgeView {
  readonly themeId: string;
  readonly label: string;
  readonly icon: string | AssetRef;
  readonly accentToken: CssTokenName;
}

export interface LogoView {
  readonly label: string;
  readonly avatar: AssetRef;
  readonly subtitle?: string;
}

export interface IconButtonView {
  readonly id: ComponentId;
  readonly icon: IconName;
  readonly label: string;
  readonly variant: 'toolbar' | 'settings' | 'danger';
  readonly disabled?: boolean;
  readonly badge?: string;
  readonly intent: UiIntent;
}

export interface SettingsButtonView extends IconButtonView {
  readonly variant: 'settings';
  readonly intent: Extract<UiIntent, { type: 'settings-requested' }>;
}

export interface ButtonView {
  readonly id: ComponentId;
  readonly variant: 'primary' | 'secondary' | 'tertiary' | 'danger';
  readonly size: 'compact' | 'standard' | 'toolbar';
  readonly intent: UiIntent;
  readonly icon?: IconName;
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly children: string;
  readonly ariaDescription?: string;
}

export interface ToolbarActionView {
  readonly id: ComponentId;
  readonly icon: IconName;
  readonly label: string;
  readonly variant: 'primary' | 'secondary' | 'tertiary';
  readonly badge?: string;
  readonly disabled?: boolean;
  readonly intent: Extract<UiIntent, { type: 'pause' | 'shuffle-requested' | 'hint-requested' }>;
}

export interface ToolbarSnapshot {
  readonly pause: ToolbarActionView;
  readonly shuffle: ToolbarActionView;
  readonly hint: ToolbarActionView;
}

export interface ProgressBarView {
  readonly id: ComponentId;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly label: string;
  readonly valueText: string;
  readonly tone: 'progress' | 'warning' | 'critical';
}

export interface MetricView {
  readonly label: string;
  readonly value: string;
  readonly tone?: 'default' | 'positive';
}

export interface HudSnapshot {
  readonly logo: LogoView;
  readonly theme: ThemeBadgeView;
  readonly progress: ProgressBarView;
  readonly timeLabel?: string;
  readonly metrics: readonly MetricView[];
  readonly settings: SettingsButtonView;
}

export interface TileView {
  readonly id: string;
  readonly asset: AssetRef;
  readonly accessibleName: string;
}

export interface HintView {
  readonly start: Coordinate;
  readonly end: Coordinate;
}

/** Private Board-layer view for selection rendering. */
export interface SelectionSnapshot {
  readonly selected: Coordinate | null;
  readonly hint: HintView | null;
}

export interface PathView {
  readonly points: readonly Coordinate[];
}

export interface BoardAnimationState {
  readonly phase: 'idle' | 'matching' | 'invalid' | 'shuffling';
}

export interface TileAnimationState {
  readonly phase: 'idle' | 'removing' | 'invalid';
}

export interface TileProps {
  readonly coordinate: Coordinate;
  readonly tile: TileView;
  readonly selected: boolean;
  readonly hinted: boolean;
  readonly disabled: boolean;
  readonly animation: TileAnimationState;
  readonly onEvent: (event: ComponentEvent) => void;
}

export interface BoardView {
  readonly id: ComponentId;
  readonly grid: ReadonlyArray<ReadonlyArray<TileView | null>>;
  readonly selected: Coordinate | null;
  readonly hint: HintView | null;
  readonly path: PathView | null;
  readonly inputEnabled: boolean;
  readonly animation: BoardAnimationState;
}

export interface UiSnapshot {
  readonly status: GameStatus;
  readonly hud: HudSnapshot;
  readonly board: BoardView;
  readonly toolbar: ToolbarSnapshot;
}

export type UiIntentHandler = (intent: UiIntent) => void;

export function routeUiIntent(event: ComponentEvent, handleIntent: UiIntentHandler): void {
  handleIntent(event.intent);
}
