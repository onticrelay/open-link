import { findConnection } from './pathfinding';
import type { Board, Coordinate, MatchCandidate } from './types';

export function findAvailableMatch(board: Board): MatchCandidate | null {
  const byType = new Map<string, Coordinate[]>();
  board.forEach((row, rowIndex) => row.forEach((type, colIndex) => {
    if (type) byType.set(type, [...(byType.get(type) ?? []), { row: rowIndex, col: colIndex }]);
  }));

  for (const coordinates of byType.values()) {
    for (let first = 0; first < coordinates.length; first += 1) {
      for (let second = first + 1; second < coordinates.length; second += 1) {
        const start = coordinates[first]!;
        const end = coordinates[second]!;
        const path = findConnection(board, start, end);
        if (path) return { start, end, path };
      }
    }
  }
  return null;
}

export function isBoardCleared(board: Board): boolean {
  return board.every((row) => row.every((tile) => tile === null));
}
