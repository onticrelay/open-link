import { describe, expect, it } from 'vitest';
import { createBoard } from '../src/core/board';
import { findConnection } from '../src/core/pathfinding';
import type { Board } from '../src/core/types';

const emptyBoard = (rows = 4, cols = 5): Board =>
  Array.from({ length: rows }, () => Array<string | null>(cols).fill(null));

function place(board: Board, type: string, ...coordinates: Array<[number, number]>): Board {
  coordinates.forEach(([row, col]) => { board[row]![col] = type; });
  return board;
}

describe('findConnection', () => {
  it('connects in a straight line', () => {
    const board = place(emptyBoard(), 'a', [1, 1], [1, 4]);
    expect(findConnection(board, { row: 1, col: 1 }, { row: 1, col: 4 }))
      .toMatchObject({ turns: 0, points: [{ row: 1, col: 1 }, { row: 1, col: 4 }] });
  });

  it('connects with one turn', () => {
    const board = place(emptyBoard(), 'a', [0, 0], [2, 2]);
    expect(findConnection(board, { row: 0, col: 0 }, { row: 2, col: 2 })?.turns).toBe(1);
  });

  it('connects with two turns', () => {
    const board = place(emptyBoard(), 'a', [1, 0], [1, 4]);
    place(board, 'x', [1, 2]);
    const path = findConnection(board, { row: 1, col: 0 }, { row: 1, col: 4 });
    expect(path?.turns).toBe(2);
  });

  it('can route through the padded outside border', () => {
    const board = place(emptyBoard(3, 4), 'a', [0, 0], [0, 3]);
    place(board, 'x', [0, 1], [0, 2], [1, 0], [1, 3]);
    const path = findConnection(board, { row: 0, col: 0 }, { row: 0, col: 3 });
    expect(path?.points.some(({ row }) => row === -1)).toBe(true);
  });

  it('returns null when the start is completely blocked', () => {
    const board = place(emptyBoard(), 'a', [1, 1], [3, 4]);
    place(board, 'x', [0, 1], [1, 0], [1, 2], [2, 1]);
    expect(findConnection(board, { row: 1, col: 1 }, { row: 3, col: 4 })).toBeNull();
  });

  it('does not connect different tile types', () => {
    const board = place(emptyBoard(), 'a', [1, 1]);
    place(board, 'b', [1, 2]);
    expect(findConnection(board, { row: 1, col: 1 }, { row: 1, col: 2 })).toBeNull();
  });

  it('rejects equal tiles when every exit is blocked', () => {
    const board = place(emptyBoard(), 'a', [1, 1], [2, 3]);
    place(board, 'x', [0, 1], [1, 0], [1, 2], [2, 1]);
    expect(findConnection(board, { row: 1, col: 1 }, { row: 2, col: 3 })).toBeNull();
  });

  it('treats removed tiles as empty space', () => {
    const board = place(emptyBoard(), 'a', [1, 0], [1, 4]);
    board[1]![2] = null;
    expect(findConnection(board, { row: 1, col: 0 }, { row: 1, col: 4 })?.turns).toBe(0);
  });
});

describe('createBoard', () => {
  it('creates an 8x12 board where every tile type has an even count', () => {
    const board = createBoard(Array.from({ length: 24 }, (_, index) => `asset-${index + 1}`));
    expect(board).toHaveLength(8);
    expect(board.every((row) => row.length === 12)).toBe(true);
    const counts = board.flat().reduce<Record<string, number>>((result, tile) => {
      if (tile) result[tile] = (result[tile] ?? 0) + 1;
      return result;
    }, {});
    expect(Object.values(counts).every((count) => count % 2 === 0)).toBe(true);
  });

  it('supports arbitrary even rows and columns', () => {
    const board = createBoard(['a', 'b', 'c'], 6, 4, () => 0.5);
    expect(board).toHaveLength(6);
    expect(board.every((row) => row.length === 4)).toBe(true);
    expect(board.flat()).toHaveLength(24);
    expect(board.flat().filter((tile) => tile === 'a')).toHaveLength(8);
  });
});
