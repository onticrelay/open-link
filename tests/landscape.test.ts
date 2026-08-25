import { describe, expect, it } from 'vitest';
import { createBoard } from '../src/core/board';
import { findConnection } from '../src/core/pathfinding';
import { mapOuterPathCoordinate } from '../src/ui/path-overlay';
import { COPIES_PER_TILE_TYPE, TOTAL_TILES } from '../src/ui/board-layout';

describe('96-tile composition', () => {
  const allTypes = Array.from({ length: 24 }, (_, index) => `tile-${index}`);

  it('uses every one of the 24 IDs four times without mutating the source list', () => {
    const input = [...allTypes];
    const board = createBoard(input, 8, 12, () => .4);
    const counts = board.flat().reduce((result, tile) => ({ ...result, [tile!]: (result[tile!] ?? 0) + 1 }), {} as Record<string, number>);
    expect(input).toEqual(allTypes); expect(board.flat()).toHaveLength(TOTAL_TILES); expect(Object.keys(counts)).toHaveLength(allTypes.length);
    expect(Object.values(counts).every((count) => count === COPIES_PER_TILE_TYPE)).toBe(true);
  });
});

describe('layout-independent path UI', () => {
  it.each([[8, 12], [12, 8]])('supports a direct connection for %ix%i dimensions', (rows, columns) => {
    const board = Array.from({ length: rows }, () => Array<string | null>(columns).fill(null)); board[0]![0] = 'a'; board[0]![columns - 1] = 'a';
    expect(findConnection(board, { row: 0, col: 0 }, { row: 0, col: columns - 1 })?.turns).toBe(0);
  });

  it('maps padded coordinates into a visible overlay gutter', () => {
    const point = mapOuterPathCoordinate({ row: -1, col: 12 }, { rows: 8, columns: 12, boardWidth: 600, boardHeight: 400, gutter: 24 });
    expect(point.row).toBeLessThan(24); expect(point.col).toBeGreaterThan(624);
  });
});
