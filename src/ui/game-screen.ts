import type { BoardView, HudSnapshot, ToolbarSnapshot, UiSnapshot } from './ui-contracts';

export interface GameScreenComposition {
  readonly id: 'game-screen';
  readonly status: UiSnapshot['status'];
  readonly hud: HudSnapshot;
  readonly board: BoardView;
  readonly toolbar: ToolbarSnapshot;
}

/**
 * Produces the Phase 1 static UI composition from a serializable snapshot.
 * Future DOM components consume this boundary instead of core game modules.
 */
export function renderStaticGameScreen(snapshot: UiSnapshot): GameScreenComposition {
  return {
    id: 'game-screen',
    status: snapshot.status,
    hud: snapshot.hud,
    board: snapshot.board,
    toolbar: snapshot.toolbar,
  };
}
