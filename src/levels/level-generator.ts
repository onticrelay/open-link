import { findAvailableMatch } from '../core/matches';
import type { Board, Coordinate } from '../core/types';
import { createLayoutPositions, type LayoutProjection } from './layout-templates';
import type { LevelDefinition } from './level-types';

function shuffle<T>(values: T[], random: () => number): T[] { const result = [...values]; for (let index = result.length - 1; index > 0; index -= 1) { const target = Math.floor(random() * (index + 1)); [result[index], result[target]] = [result[target]!, result[index]!]; } return result; }
const adjacent = (a: Coordinate, b: Coordinate): boolean => Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;

function adjacentSlots(positions: Coordinate[], random: () => number): Array<[number, number]> {
  const candidates: Array<[number, number]> = [];
  positions.forEach((point, index) => positions.slice(index + 1).forEach((other, offset) => { if (adjacent(point, other)) candidates.push([index, index + offset + 1]); }));
  const used = new Set<number>(); const selected: Array<[number, number]> = [];
  for (const pair of shuffle(candidates, random)) {
    if (used.has(pair[0]) || used.has(pair[1])) continue;
    used.add(pair[0]); used.add(pair[1]); selected.push(pair);
  }
  return selected;
}

export function generateLevelBoard(level: LevelDefinition, tileIds: readonly string[], rows: number, columns: number, random: () => number = Math.random, projection: LayoutProjection = 'standard'): Board {
  if (tileIds.length < level.uniqueTileTypes) throw new Error('Not enough tile assets for level');
  const positions = createLayoutPositions(level.layoutTemplate, rows, columns, level.tileCount, random, projection);
  const selectedTypes = shuffle([...tileIds], random).slice(0, level.uniqueTileTypes);
  if (level.pairGroupSizes.length !== selectedTypes.length || level.pairGroupSizes.some((copies) => copies !== 2 && copies !== 4) || level.pairGroupSizes.reduce((sum, copies) => sum + copies, 0) !== level.tileCount) throw new Error('Level pair distribution must exactly match occupancy');
  const slots = adjacentSlots(positions, random);
  if (!slots.length) throw new Error('Layout has no adjacent opening slots');
  // A fully shuffled board is the default. Bias promotes only two-tile pairs, never a whole four-copy
  // group, so Stage 3+ gains search cost without reviving the old AAAA/BBBB clustering behaviour.
  const promotedPairs = Math.max(1, Math.min(selectedTypes.length, Math.round(selectedTypes.length * level.adjacencyBias ** 2)));
  const pairIndexes = shuffle(selectedTypes.map((_, index) => index), random).slice(0, Math.min(promotedPairs, slots.length));
  const promoted = new Set(pairIndexes);
  const remaining = selectedTypes.flatMap((id, index) => Array<string>(level.pairGroupSizes[index]! - (promoted.has(index) ? 2 : 0)).fill(id));
  const tiles: Array<string | null> = Array(level.tileCount).fill(null);
  pairIndexes.forEach((typeIndex, index) => { const [first, second] = slots[index]!; tiles[first] = selectedTypes[typeIndex]!; tiles[second] = selectedTypes[typeIndex]!; });
  const shuffledRemainder = shuffle(remaining, random); let remainderIndex = 0;
  tiles.forEach((tile, index) => { if (tile === null) tiles[index] = shuffledRemainder[remainderIndex++]!; });
  const board: Board = Array.from({ length: rows }, () => Array<string | null>(columns).fill(null));
  positions.forEach(({ row, col }, index) => { board[row]![col] = tiles[index]!; });
  if (!findAvailableMatch(board)) throw new Error('Generated level has no legal opening match');
  return board;
}

export function adjacencyRate(board: Board): number {
  let near = 0; let total = 0; board.forEach((row, rowIndex) => row.forEach((tile, colIndex) => { if (!tile) return; [[rowIndex + 1, colIndex], [rowIndex, colIndex + 1]].forEach(([r, c]) => { const other = board[r!]?.[c!]; if (other) { total += 1; if (other === tile) near += 1; } }); })); return total ? near / total : 0;
}

// Layout is visual rhythm only. Difficulty comes from board population, tile variety and adjacency.
export function estimateStageDifficulty(level: LevelDefinition): number { return level.tileCount / 96 * .5 + level.uniqueTileTypes / 24 * .25 + (1 - level.adjacencyBias) * .25; }

export function boardDifficultyMetrics(board: Board): { activeTiles: number; uniqueTiles: number; immediatePairs: number; exposedEdgeRatio: number; emptyCellRatio: number; adjacentMatchRatio: number } {
  const tiles = board.flat().filter((tile): tile is string => Boolean(tile)); let exposed = 0; let sides = 0; let immediatePairs = 0;
  board.forEach((row, r) => row.forEach((tile, c) => { if (!tile) return; [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr, dc]) => { sides += 1; const other = board[r + dr!]?.[c + dc!]; if (!other) exposed += 1; if ((dr === 1 || dc === 1) && other === tile) immediatePairs += 1; }); }));
  return { activeTiles: tiles.length, uniqueTiles: new Set(tiles).size, immediatePairs, exposedEdgeRatio: sides ? exposed / sides : 0, emptyCellRatio: 1 - tiles.length / Math.max(1, board.length * (board[0]?.length ?? 0)), adjacentMatchRatio: adjacencyRate(board) };
}
