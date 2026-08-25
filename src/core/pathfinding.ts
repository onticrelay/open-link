import type { Board, ConnectionPath, Coordinate } from './types';

const DIRECTIONS = [
  { row: -1, col: 0 },
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
] as const;

interface SearchNode extends Coordinate {
  direction: number;
  turns: number;
  path: Coordinate[];
}

const same = (a: Coordinate, b: Coordinate) => a.row === b.row && a.col === b.col;

function compress(points: Coordinate[]): Coordinate[] {
  return points.filter((point, index) => {
    if (index === 0 || index === points.length - 1) return true;
    const previous = points[index - 1]!;
    const next = points[index + 1]!;
    return (point.row - previous.row) !== (next.row - point.row)
      || (point.col - previous.col) !== (next.col - point.col);
  });
}

export function findConnection(
  board: Board,
  start: Coordinate,
  end: Coordinate,
): ConnectionPath | null {
  const rows = board.length;
  const cols = board[0]?.length ?? 0;
  const startType = board[start.row]?.[start.col];
  const endType = board[end.row]?.[end.col];
  if (!startType || startType !== endType || same(start, end)) return null;

  const paddedStart = { row: start.row + 1, col: start.col + 1 };
  const paddedEnd = { row: end.row + 1, col: end.col + 1 };
  const queue: SearchNode[] = [{ ...paddedStart, direction: -1, turns: 0, path: [paddedStart] }];
  const best = new Map<string, number>();

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor]!;
    for (let direction = 0; direction < DIRECTIONS.length; direction += 1) {
      const delta = DIRECTIONS[direction]!;
      const turns = current.direction === -1 || current.direction === direction
        ? current.turns
        : current.turns + 1;
      if (turns > 2) continue;

      const next = { row: current.row + delta.row, col: current.col + delta.col };
      if (next.row < 0 || next.row > rows + 1 || next.col < 0 || next.col > cols + 1) continue;
      const isEnd = same(next, paddedEnd);
      const inside = next.row >= 1 && next.row <= rows && next.col >= 1 && next.col <= cols;
      if (inside && !isEnd && board[next.row - 1]?.[next.col - 1] !== null) continue;

      const path = [...current.path, next];
      if (isEnd) {
        const points = compress(path).map(({ row, col }) => ({ row: row - 1, col: col - 1 }));
        return { points, turns };
      }

      const key = `${next.row},${next.col},${direction}`;
      if ((best.get(key) ?? 3) <= turns) continue;
      best.set(key, turns);
      queue.push({ ...next, direction, turns, path });
    }
  }

  return null;
}
