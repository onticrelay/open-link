import { findAvailableMatch } from './matches';
import type { Board, Coordinate, TileType } from './types';

export const MAX_SHUFFLE_ATTEMPTS = 40;

export type ShuffleResult = { ok: true; board: Board } | { ok: false };

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target]!, result[index]!];
  }
  return result;
}

function fill(board: Board, positions: Coordinate[], tiles: TileType[]): Board {
  const result = board.map((row) => [...row]);
  positions.forEach(({ row, col }, index) => { result[row]![col] = tiles[index]!; });
  return result;
}

function collect(board: Board): { positions: Coordinate[]; tiles: TileType[] } {
  const positions: Coordinate[] = [];
  const tiles: TileType[] = [];
  board.forEach((row, rowIndex) => row.forEach((tile, colIndex) => {
    if (tile) { positions.push({ row: rowIndex, col: colIndex }); tiles.push(tile); }
  }));
  return { positions, tiles };
}

export function shuffleRemaining(
  board: Board,
  random: () => number = Math.random,
  maxAttempts = MAX_SHUFFLE_ATTEMPTS,
): ShuffleResult {
  const { positions, tiles } = collect(board);
  if (tiles.length < 2) return { ok: false };

  const counts = new Map<string, number>();
  tiles.forEach((tile) => counts.set(tile, (counts.get(tile) ?? 0) + 1));
  const pairTypes = [...counts].filter(([, count]) => count >= 2).map(([type]) => type);
  if (pairTypes.length === 0) return { ok: false };

  for (let attempt = 0; attempt < Math.max(0, maxAttempts); attempt += 1) {
    const candidate = fill(board, positions, shuffled(tiles, random));
    if (findAvailableMatch(candidate)) return { ok: true, board: candidate };
  }

  // Finite deterministic fallback: try every pair type at every position pair,
  // and only report success after validating the completed board.
  for (const pairType of pairTypes) {
    for (let first = 0; first < positions.length; first += 1) {
      for (let second = first + 1; second < positions.length; second += 1) {
        const pairPositions = [positions[first]!, positions[second]!];
        const remainingPositions = positions.filter((_, index) => index !== first && index !== second);
        let removed = 0;
        const remainingTiles = tiles.filter((tile) => tile !== pairType || removed++ >= 2);
        const candidate = fill(board, remainingPositions, remainingTiles);
        for (const position of pairPositions) candidate[position.row]![position.col] = pairType;
        if (findAvailableMatch(candidate)) return { ok: true, board: candidate };
      }
    }
  }
  return { ok: false };
}
