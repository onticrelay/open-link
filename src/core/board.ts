import type { Board } from './types';

export const BOARD_ROWS = 8;
export const BOARD_COLUMNS = 12;

export function createBoard(
  tileTypes: readonly string[],
  rows = BOARD_ROWS,
  cols = BOARD_COLUMNS,
  random: () => number = Math.random,
): Board {
  const size = rows * cols;
  if (size % 2 !== 0) throw new Error('Board size must be even');
  if (tileTypes.length === 0 || size % tileTypes.length !== 0 || (size / tileTypes.length) % 2 !== 0) {
    throw new Error('Each tile type must have an even count');
  }

  const copiesPerType = size / tileTypes.length;
  const tiles = tileTypes.flatMap((type) => Array<string>(copiesPerType).fill(type));

  for (let index = tiles.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [tiles[index], tiles[target]] = [tiles[target]!, tiles[index]!];
  }

  return Array.from({ length: rows }, (_, row) =>
    tiles.slice(row * cols, (row + 1) * cols),
  );
}
