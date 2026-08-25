import type { Board, ConnectionPath, Coordinate, GameStatus, MatchCandidate } from '../core/types';
import type { AssetRef, BoardAnimationState, HudSnapshot, ToolbarSnapshot, UiSnapshot } from './ui-contracts';

export interface UiSnapshotSource {
  readonly status: GameStatus;
  readonly board: Board;
  readonly selected: Coordinate | null;
  readonly hint: MatchCandidate | null;
  readonly path: ConnectionPath | null;
  readonly inputEnabled: boolean;
  readonly boardAnimation: BoardAnimationState;
  readonly hud: HudSnapshot;
  readonly toolbar: ToolbarSnapshot;
  readonly assetForTile: (tileId: string) => AssetRef;
  readonly tileAccessibleName?: (tileId: string, row: number, col: number) => string;
}

const tileAccessibleName = (tileId: string, row: number, col: number): string =>
  `${tileId}, row ${row + 1}, column ${col + 1}`;

export function createUiSnapshot(source: UiSnapshotSource): UiSnapshot {
  return {
    status: source.status,
    hud: source.hud,
    board: {
      id: 'game-board',
      grid: source.board.map((row, rowIndex) => row.map((tileId, colIndex) => (
        tileId === null ? null : {
          id: tileId,
          asset: source.assetForTile(tileId),
          accessibleName: source.tileAccessibleName?.(tileId, rowIndex, colIndex) ?? tileAccessibleName(tileId, rowIndex, colIndex),
        }
      ))),
      selected: source.selected,
      hint: source.hint ? { start: source.hint.start, end: source.hint.end } : null,
      path: source.path ? { points: source.path.points } : null,
      inputEnabled: source.inputEnabled,
      animation: source.boardAnimation,
    },
    toolbar: source.toolbar,
  };
}
