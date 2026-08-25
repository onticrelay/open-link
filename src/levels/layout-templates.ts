import type { Coordinate } from '../core/types';
import type { LayoutDifficultyProfile, LevelLayoutId } from './level-types';

export const LEVEL_LAYOUT_IDS: readonly LevelLayoutId[] = ['compact-rectangle', 'very-light-gap', 'compact-small-gaps', 'shallow-center-hole', 'near-full-small-gaps', 'corner-gaps', 'side-notches', 'sparse-random-holes', 'center-hole', 'cross', 'twin-islands', 'ring', 'stepped', 'heart', 'star', 'diamond-hollow', 'cross-large', 'four-islands', 'wave', 'zigzag', 'maze', 'spiral', 'broken-ring', 'corner-blocks', 'random-holes'];
export const LAYOUT_DIFFICULTY: Record<LevelLayoutId, LayoutDifficultyProfile> = {
  'compact-rectangle': { exposedEdgeFactor: .10, openCorridorFactor: .05, fragmentationFactor: 0, estimatedDifficultyOffset: 0, matureOnly: false },
  'very-light-gap': { exposedEdgeFactor: .12, openCorridorFactor: .08, fragmentationFactor: .02, estimatedDifficultyOffset: .02, matureOnly: false },
  'compact-small-gaps': { exposedEdgeFactor: .14, openCorridorFactor: .10, fragmentationFactor: .03, estimatedDifficultyOffset: .04, matureOnly: false },
  'shallow-center-hole': { exposedEdgeFactor: .18, openCorridorFactor: .13, fragmentationFactor: .04, estimatedDifficultyOffset: .08, matureOnly: false },
  'near-full-small-gaps': { exposedEdgeFactor: .13, openCorridorFactor: .09, fragmentationFactor: .03, estimatedDifficultyOffset: .05, matureOnly: false },
  'corner-gaps': { exposedEdgeFactor: .16, openCorridorFactor: .10, fragmentationFactor: .02, estimatedDifficultyOffset: .03, matureOnly: true },
  'side-notches': { exposedEdgeFactor: .20, openCorridorFactor: .15, fragmentationFactor: .04, estimatedDifficultyOffset: -.04, matureOnly: true },
  'sparse-random-holes': { exposedEdgeFactor: .22, openCorridorFactor: .17, fragmentationFactor: .08, estimatedDifficultyOffset: -.02, matureOnly: true },
  'center-hole': { exposedEdgeFactor: .28, openCorridorFactor: .24, fragmentationFactor: .08, estimatedDifficultyOffset: -.10, matureOnly: true },
  cross: { exposedEdgeFactor: .45, openCorridorFactor: .38, fragmentationFactor: .12, estimatedDifficultyOffset: -.22, matureOnly: true },
  'twin-islands': { exposedEdgeFactor: .42, openCorridorFactor: .34, fragmentationFactor: .32, estimatedDifficultyOffset: -.18, matureOnly: true },
  ring: { exposedEdgeFactor: .30, openCorridorFactor: .27, fragmentationFactor: .12, estimatedDifficultyOffset: -.08, matureOnly: true },
  stepped: { exposedEdgeFactor: .25, openCorridorFactor: .20, fragmentationFactor: .10, estimatedDifficultyOffset: -.05, matureOnly: true },
  heart: { exposedEdgeFactor: .24, openCorridorFactor: .20, fragmentationFactor: .08, estimatedDifficultyOffset: 0, matureOnly: true },
  star: { exposedEdgeFactor: .30, openCorridorFactor: .25, fragmentationFactor: .12, estimatedDifficultyOffset: 0, matureOnly: true },
  'diamond-hollow': { exposedEdgeFactor: .30, openCorridorFactor: .28, fragmentationFactor: .12, estimatedDifficultyOffset: 0, matureOnly: true },
  'cross-large': { exposedEdgeFactor: .34, openCorridorFactor: .28, fragmentationFactor: .08, estimatedDifficultyOffset: 0, matureOnly: true },
  'four-islands': { exposedEdgeFactor: .42, openCorridorFactor: .34, fragmentationFactor: .30, estimatedDifficultyOffset: 0, matureOnly: true },
  wave: { exposedEdgeFactor: .28, openCorridorFactor: .23, fragmentationFactor: .10, estimatedDifficultyOffset: 0, matureOnly: true },
  zigzag: { exposedEdgeFactor: .30, openCorridorFactor: .25, fragmentationFactor: .14, estimatedDifficultyOffset: 0, matureOnly: true },
  maze: { exposedEdgeFactor: .34, openCorridorFactor: .30, fragmentationFactor: .16, estimatedDifficultyOffset: 0, matureOnly: true },
  spiral: { exposedEdgeFactor: .32, openCorridorFactor: .28, fragmentationFactor: .14, estimatedDifficultyOffset: 0, matureOnly: true },
  'broken-ring': { exposedEdgeFactor: .32, openCorridorFactor: .30, fragmentationFactor: .14, estimatedDifficultyOffset: 0, matureOnly: true },
  'corner-blocks': { exposedEdgeFactor: .40, openCorridorFactor: .32, fragmentationFactor: .28, estimatedDifficultyOffset: 0, matureOnly: true },
  'random-holes': { exposedEdgeFactor: .28, openCorridorFactor: .24, fragmentationFactor: .12, estimatedDifficultyOffset: 0, matureOnly: true },
};

const distance = (point: Coordinate, rows: number, columns: number): number => Math.abs(point.row - (rows - 1) / 2) + Math.abs(point.col - (columns - 1) / 2);
const all = (rows: number, columns: number): Coordinate[] => Array.from({ length: rows * columns }, (_, index) => ({ row: Math.floor(index / columns), col: index % columns }));
export type LayoutProjection = 'standard' | 'mobile-wide';

function shuffle<T>(values: readonly T[], random: () => number): T[] { const result = [...values]; for (let index = result.length - 1; index > 0; index -= 1) { const target = Math.floor(random() * (index + 1)); [result[index], result[target]] = [result[target]!, result[index]!]; } return result; }

function symmetricRandomHoles(points: Coordinate[], rows: number, columns: number, count: number, random: () => number): Coordinate[] {
  const pairs = points.filter((point) => point.row < rows - 1 - point.row || (point.row === rows - 1 - point.row && point.col <= columns - 1 - point.col)).map((point) => [point, { row: rows - 1 - point.row, col: columns - 1 - point.col }] as const).filter(([first, second]) => first.row !== second.row || first.col !== second.col);
  return shuffle(pairs, random).slice(0, count / 2).flat().sort((a, b) => a.row - b.row || a.col - b.col);
}

function normalizeMobileWidePositions(positions: Coordinate[], columns: number): Coordinate[] {
  if (!positions.length || columns < 2) return positions;
  const occupiedColumns = [...new Set(positions.map(({ col }) => col))].sort((a, b) => a - b);
  const first = occupiedColumns[0]!; const last = occupiedColumns.at(-1)!;
  if (first === 0 && last === columns - 1 || first === last) return positions;
  const projected = new Map(occupiedColumns.map((col) => [col, Math.round((col - first) / (last - first) * (columns - 1))]));
  return positions.map(({ row, col }) => ({ row, col: projected.get(col)! })).sort((a, b) => a.row - b.row || a.col - b.col);
}

export function createLayoutPositions(layout: LevelLayoutId, rows: number, columns: number, count: number, random: () => number = Math.random, projection: LayoutProjection = 'standard'): Coordinate[] {
  if (!Number.isInteger(count) || count < 0 || count > rows * columns) throw new Error('Layout cannot fit requested tile count');
  const points = all(rows, columns); const cr = (rows - 1) / 2; const cc = (columns - 1) / 2;
  if (layout === 'random-holes') {
    const selected = symmetricRandomHoles(points, rows, columns, count, random);
    return projection === 'mobile-wide' ? normalizeMobileWidePositions(selected, columns) : selected;
  }
  const score = (p: Coordinate): number => { const dr = Math.abs(p.row - cr); const dc = Math.abs(p.col - cc);
    const d = projection === 'mobile-wide' ? dr * (columns / rows) + dc * (rows / columns) : distance(p, rows, columns);
    if (layout === 'compact-rectangle') return d;
    if (layout === 'very-light-gap') return d + ((p.row + p.col * 2) % 11 === 0 ? 3 : 0);
    if (layout === 'compact-small-gaps') return d + ((p.row * 3 + p.col) % 13 === 0 ? 5 : 0);
    if (layout === 'shallow-center-hole') return d < 1.2 ? 18 + d : d;
    if (layout === 'near-full-small-gaps') return ((p.row * 7 + p.col * 5) % 17 === 0 ? 20 : 0) + d * .05;
    if (layout === 'corner-gaps') return -Math.min(p.row + p.col, p.row + columns - 1 - p.col, rows - 1 - p.row + p.col, rows - 1 - p.row + columns - 1 - p.col);
    if (layout === 'side-notches') return (p.col === 0 || p.col === columns - 1) && Math.abs(p.row - cr) < 2 ? 20 : d * .05;
    if (layout === 'sparse-random-holes') return ((p.row * 17 + p.col * 31) % 19) + d * .01;
    if (layout === 'center-hole') return d < 2 ? 100 + d : d;
    if (layout === 'cross') return Math.min(dr, dc) * 12 + d;
    if (layout === 'twin-islands') return Math.min(Math.abs(p.col - columns * .27), Math.abs(p.col - columns * .73)) + dr * .8 + (Math.abs(p.col - cc) < 1 ? 30 : 0);
    if (layout === 'ring') return Math.abs(d - Math.min(rows, columns) * .42) + (d < 2 ? 30 : 0);
    const x = (p.col - cc) / Math.max(1, cc); const y = (p.row - cr) / Math.max(1, cr); const radius = Math.hypot(x, y); const angle = Math.atan2(y, x);
    if (layout === 'heart') { const heart = (x * x + y * y - .72) ** 3 - x * x * y ** 3; return heart + (y < -.65 ? .5 : 0); }
    if (layout === 'star') return radius / (.58 + .20 * Math.cos(5 * (angle + Math.PI / 2)));
    if (layout === 'diamond-hollow') return Math.abs(Math.abs(x) + Math.abs(y) - .76) + (Math.abs(x) + Math.abs(y) < .28 ? .55 : 0);
    if (layout === 'cross-large') return Math.min(Math.abs(x) * .75, Math.abs(y)) + radius * .08;
    if (layout === 'four-islands') return Math.min(Math.hypot(x - .56, y - .56), Math.hypot(x + .56, y - .56), Math.hypot(x - .56, y + .56), Math.hypot(x + .56, y + .56));
    if (layout === 'wave') return Math.min(Math.abs(y - .42 * Math.sin(x * Math.PI * 1.6)), Math.abs(y + .42 * Math.sin(x * Math.PI * 1.6))) + radius * .08;
    if (layout === 'zigzag') return Math.abs(Math.abs(y) - (.15 + .48 * Math.abs(x))) + radius * .12;
    if (layout === 'maze') return d * .06 + ((Math.floor(Math.abs(x) * 4) + Math.floor(Math.abs(y) * 3)) % 2 ? .35 : 0) + ((Math.floor(Math.abs(x) * 9) + Math.floor(Math.abs(y) * 7)) % 5 === 0 ? .16 : 0);
    if (layout === 'spiral') { const spiralRadius = .18 + (Math.abs(angle) / Math.PI) * .72; return Math.abs(radius - spiralRadius) + Math.abs(radius - (spiralRadius - .26)) * .45; }
    if (layout === 'broken-ring') return Math.abs(radius - .72) + ((Math.abs(y) > .45 && Math.abs(x) < .28) ? .75 : 0);
    if (layout === 'corner-blocks') return Math.min(Math.hypot(x - .72, y - .72), Math.hypot(x + .72, y - .72), Math.hypot(x - .72, y + .72), Math.hypot(x + .72, y + .72));
    return d + ((p.row + Math.floor(p.col / 2)) % 3) * 2;
  };
  const selected = points.sort((a, b) => score(a) - score(b) || a.row - b.row || a.col - b.col).slice(0, count).sort((a, b) => a.row - b.row || a.col - b.col);
  return projection === 'mobile-wide' ? normalizeMobileWidePositions(selected, columns) : selected;
}
