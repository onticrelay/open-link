import type { Coordinate } from '../core/types';

export interface BoardGeometry {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly rows: number;
  readonly columns: number;
}

export interface BoardPosition {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
}

export interface PointerPosition {
  readonly x: number;
  readonly y: number;
}

export interface OuterBoardGeometry {
  readonly rows: number;
  readonly columns: number;
  readonly boardWidth: number;
  readonly boardHeight: number;
  readonly gutter: number;
}

/** Translates a logical board coordinate into its rendered rectangular position. */
export function mapBoardCoordinateToPosition(coordinate: Coordinate, geometry: BoardGeometry): BoardPosition {
  const width = geometry.width / geometry.columns;
  const height = geometry.height / geometry.rows;
  const left = geometry.left + coordinate.col * width;
  const top = geometry.top + coordinate.row * height;
  return { left, top, width, height, centerX: left + width / 2, centerY: top + height / 2 };
}

/** Translates a pointer position into a logical board coordinate, or null when outside the board. */
export function mapPointerToBoardCoordinate(pointer: PointerPosition, geometry: BoardGeometry): Coordinate | null {
  if (pointer.x < geometry.left || pointer.x >= geometry.left + geometry.width || pointer.y < geometry.top || pointer.y >= geometry.top + geometry.height) return null;
  return {
    row: Math.floor((pointer.y - geometry.top) / (geometry.height / geometry.rows)),
    col: Math.floor((pointer.x - geometry.left) / (geometry.width / geometry.columns)),
  };
}

/** Translates path coordinates beyond the board edge into the surrounding overlay gutter. */
export function mapOuterBoardCoordinate(point: Coordinate, { rows, columns, boardWidth, boardHeight, gutter }: OuterBoardGeometry): Coordinate {
  const center = (index: number, count: number, size: number): number => gutter + (index + .5) * size / count;
  const outer = (index: number, count: number, size: number): number => index < 0 ? gutter * .45 : gutter * 2 + size - gutter * .45;
  return {
    row: point.row < 0 || point.row >= rows ? outer(point.row, rows, boardHeight) : center(point.row, rows, boardHeight),
    col: point.col < 0 || point.col >= columns ? outer(point.col, columns, boardWidth) : center(point.col, columns, boardWidth),
  };
}
