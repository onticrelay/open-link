import type { Coordinate } from '../core/types';
import { mapOuterBoardCoordinate } from './coordinate-mapper';
import { createSelectionRuntime } from './selection';
import { createTileRuntime, type TileRuntime } from './tile';
import type { BoardView, ComponentEvent } from './ui-contracts';

export interface BoardProps extends BoardView {
  readonly onEvent: (event: ComponentEvent) => void;
}

export interface BoardRuntime {
  readonly element: HTMLElement;
  readonly boardElement: HTMLElement;
  update(props: BoardProps): void;
  clear(): void;
  flashInvalid(coordinates: readonly Coordinate[]): void;
  destroy(): void;
}

/**
 * Board is the sole DOM owner for the playable matrix and its local overlays.
 * It only renders supplied views; game rules stay with the application/core.
 */
export function createBoardRuntime(initialProps: BoardProps): BoardRuntime {
  const element = document.createElement('section');
  element.className = 'ui-board-runtime';

  const boardElement = document.createElement('div');
  boardElement.className = 'board';
  boardElement.dataset.testid = 'game-board';
  boardElement.setAttribute('role', 'grid');
  boardElement.setAttribute('aria-label', 'Open-Link 棋盘');

  const pathLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  pathLayer.classList.add('path-layer');
  pathLayer.dataset.testid = 'connection-path';
  pathLayer.setAttribute('aria-hidden', 'true');
  const pathLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  pathLine.setAttribute('hidden', '');
  pathLayer.append(pathLine);
  const selection = createSelectionRuntime();
  element.append(boardElement, selection.element, pathLayer);

  let props = initialProps;
  let pathGlowTimer: number | null = null;
  const tiles = new Map<number, TileRuntime>();
  const resizeObserver = new ResizeObserver(() => drawPath());
  resizeObserver.observe(element);

  const drawPath = (): void => {
    const path = props.path;
    if (!path || path.points.length === 0) {
      pathLine.classList.remove('path-animating', 'line-finish-glow');
      pathLine.setAttribute('hidden', '');
      pathLine.removeAttribute('points');
      return;
    }
    const overlayRect = pathLayer.getBoundingClientRect();
    const boardRect = boardElement.getBoundingClientRect();
    pathLayer.setAttribute('viewBox', `0 0 ${overlayRect.width} ${overlayRect.height}`);
    const rows = props.grid.length;
    const columns = props.grid[0]?.length ?? 0;
    const points = path.points.map((point) => {
      const tile = boardElement.querySelector<HTMLElement>(`[data-row="${point.row}"][data-col="${point.col}"]`);
      if (tile) {
        const rect = tile.getBoundingClientRect();
        return `${rect.left - overlayRect.left + rect.width / 2},${rect.top - overlayRect.top + rect.height / 2}`;
      }
      const mapped = mapOuterBoardCoordinate(point, {
        rows, columns, boardWidth: boardRect.width, boardHeight: boardRect.height,
        gutter: Math.max(0, boardRect.left - overlayRect.left),
      });
      return `${mapped.col},${mapped.row}`;
    });
    pathLine.setAttribute('points', points.join(' '));
    pathLine.classList.remove('path-animating', 'line-finish-glow');
    pathLine.removeAttribute('hidden');
    pathLine.classList.add('path-animating');
    if (pathGlowTimer !== null) window.clearTimeout(pathGlowTimer);
    pathGlowTimer = window.setTimeout(() => pathLine.classList.add('line-finish-glow'), 120);
  };

  const render = (): void => {
    const rows = props.grid.length;
    const columns = props.grid[0]?.length ?? 0;
    boardElement.dataset.rows = String(rows);
    boardElement.dataset.columns = String(columns);
    boardElement.dataset.animation = props.animation.phase;
    boardElement.dataset.inputEnabled = String(props.inputEnabled);
    boardElement.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
    boardElement.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;

    props.grid.forEach((row, rowIndex) => row.forEach((view, colIndex) => {
      const index = rowIndex * columns + colIndex;
      let cell = boardElement.children.item(index) as HTMLElement | null;
      if (!cell) {
        cell = document.createElement('div');
        cell.className = 'tile-cell';
        cell.setAttribute('role', 'gridcell');
        boardElement.append(cell);
      }
      cell.dataset.cellRow = String(rowIndex);
      cell.dataset.cellCol = String(colIndex);
      let tile = tiles.get(index);
      if (!view) {
        cell.classList.add('is-empty');
        tile?.beginRemoval();
        return;
      }
      cell.classList.remove('is-empty');
      const coordinate = { row: rowIndex, col: colIndex };
      const tileProps = { coordinate, tile: view, selected: false, hinted: false, disabled: !props.inputEnabled, animation: { phase: 'idle' as const }, onEvent: props.onEvent };
      if (!tile || tile.removed || tile.element.dataset.tileId !== view.id || tile.element.classList.contains('removing')) {
        tile?.destroy();
        tile = createTileRuntime(tileProps);
        cell.replaceChildren(tile.element);
        tiles.set(index, tile);
      } else tile.update(tileProps);
    }));
    while (boardElement.children.length > rows * columns) boardElement.lastElementChild?.remove();
    [...tiles.entries()].forEach(([index, tile]) => {
      if (index < rows * columns) return;
      tile.destroy();
      tiles.delete(index);
    });
    selection.update({ selected: props.selected, hint: props.hint }, (coordinate) => tiles.get(coordinate.row * columns + coordinate.col)?.element ?? null);
    drawPath();
  };

  const runtime: BoardRuntime = {
    element,
    boardElement,
    update(nextProps) { props = nextProps; render(); },
    clear() { props = { ...props, grid: [], selected: null, hint: null, path: null }; selection.clear(); tiles.forEach((tile) => tile.destroy()); tiles.clear(); boardElement.replaceChildren(); drawPath(); },
    flashInvalid(coordinates) {
      coordinates.forEach((coordinate) => tiles.get(coordinate.row * (props.grid[0]?.length ?? 0) + coordinate.col)?.flashInvalid());
    },
    destroy() { if (pathGlowTimer !== null) window.clearTimeout(pathGlowTimer); resizeObserver.disconnect(); selection.destroy(); tiles.forEach((tile) => tile.destroy()); element.remove(); },
  };
  render();
  return runtime;
}

/** Compatibility entry point for the Phase 7 static Board contract. */
export function createBoard(props: BoardProps): HTMLElement {
  const board = document.createElement('section');
  board.id = props.id;
  board.className = 'ui-board';
  board.dataset.animation = props.animation.phase;
  board.dataset.inputEnabled = String(props.inputEnabled);
  const frame = document.createElement('div');
  frame.className = 'ui-board__frame';
  const field = document.createElement('div');
  field.className = 'ui-board__field';
  field.setAttribute('role', 'grid');
  field.setAttribute('aria-label', 'Game board');
  field.style.setProperty('--board-rows', String(props.grid.length));
  field.style.setProperty('--board-columns', String(props.grid[0]?.length ?? 0));
  props.grid.forEach((row, rowIndex) => {
    const renderedRow = document.createElement('div');
    renderedRow.className = 'ui-board__row';
    renderedRow.setAttribute('role', 'row');
    row.forEach((tile, columnIndex) => {
      const slot = document.createElement('div');
      slot.className = 'ui-board__slot';
      slot.setAttribute('role', 'gridcell');
      slot.dataset.row = String(rowIndex);
      slot.dataset.column = String(columnIndex);
      slot.dataset.occupied = String(tile !== null);
      renderedRow.append(slot);
    });
    field.append(renderedRow);
  });
  frame.append(field);
  board.append(frame);
  return board;
}
