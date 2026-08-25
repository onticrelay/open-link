import { describe, expect, it } from 'vitest';
import { renderStaticGameScreen } from '../src/ui/game-screen';
import { routeUiIntent, type UiIntent } from '../src/ui/ui-contracts';
import { createUiSnapshot, type UiSnapshotSource } from '../src/ui/ui-snapshot';

const source = (): UiSnapshotSource => ({
  status: 'playing',
  board: [['acorn', null], ['owl', 'fox']],
  selected: { row: 0, col: 0 },
  hint: { start: { row: 1, col: 0 }, end: { row: 1, col: 1 }, path: { points: [{ row: 1, col: 0 }, { row: 1, col: 1 }], turns: 0 } },
  path: { points: [{ row: 0, col: 0 }, { row: 1, col: 0 }], turns: 0 },
  inputEnabled: true,
  boardAnimation: { phase: 'idle' },
  hud: {
    logo: { label: 'Open-Link', avatar: { id: 'logo-avatar', url: '/assets/logo.png', alt: '' }, subtitle: 'Cozy Puzzle' },
    theme: { themeId: 'forest', label: 'Forest', icon: '🌲', accentToken: '--color-theme-accent' },
    progress: { id: 'stage-progress', value: 2, min: 1, max: 10, label: 'Stage', valueText: '2 / 10', tone: 'progress' },
    metrics: [{ label: 'Score', value: '200' }, { label: 'Best', value: '400' }, { label: 'Moves', value: '12' }],
    settings: { id: 'hud.settings', icon: 'timer', label: 'Settings', variant: 'settings', intent: { type: 'settings-requested' } },
  },
  toolbar: {
    pause: { id: 'pause', icon: 'pause', label: 'Pause', variant: 'tertiary', disabled: false, intent: { type: 'pause' } },
    shuffle: { id: 'shuffle', icon: 'shuffle', label: 'Shuffle', variant: 'secondary', disabled: false, badge: '2', intent: { type: 'shuffle-requested' } },
    hint: { id: 'hint', icon: 'hint', label: 'Hint', variant: 'primary', disabled: true, badge: '0', intent: { type: 'hint-requested' } },
  },
  assetForTile: (tileId) => ({ id: tileId, url: `/assets/${tileId}.png`, alt: '' }),
});

describe('UI snapshot boundary', () => {
  it('maps a core board snapshot into static UI views without changing board state', () => {
    const input = source();
    const snapshot = createUiSnapshot(input);
    expect(snapshot.status).toBe('playing');
    expect(snapshot.board.grid[0]?.[0]).toEqual({ id: 'acorn', asset: { id: 'acorn', url: '/assets/acorn.png', alt: '' }, accessibleName: 'acorn, row 1, column 1' });
    expect(snapshot.board.grid[0]?.[1]).toBeNull();
    expect(snapshot.board.hint).toEqual({ start: { row: 1, col: 0 }, end: { row: 1, col: 1 } });
    expect(snapshot.board.path).toEqual({ points: [{ row: 0, col: 0 }, { row: 1, col: 0 }] });
    expect(input.board).toEqual([['acorn', null], ['owl', 'fox']]);
  });

  it('composes HUD, Board, and Toolbar from only the UI snapshot', () => {
    const screen = renderStaticGameScreen(createUiSnapshot(source()));
    expect(screen.id).toBe('game-screen');
    expect(screen.hud).toEqual(source().hud);
    expect(screen.board.id).toBe('game-board');
    expect(Object.values(screen.toolbar).map(({ id }) => id)).toEqual(['pause', 'shuffle', 'hint']);
  });

  it('routes typed component intents upward without UI-owned game mutations', () => {
    const received: UiIntent[] = [];
    routeUiIntent({ source: 'toolbar.shuffle', intent: { type: 'shuffle-requested' } }, (intent) => received.push(intent));
    routeUiIntent({ source: 'board.tile', intent: { type: 'select-tile', coordinate: { row: 2, col: 3 } } }, (intent) => received.push(intent));
    expect(received).toEqual([{ type: 'shuffle-requested' }, { type: 'select-tile', coordinate: { row: 2, col: 3 } }]);
  });
});
