import { describe, expect, it } from 'vitest';
import { mapBoardCoordinateToPosition, mapPointerToBoardCoordinate } from '../src/ui/coordinate-mapper';

const geometry = { left: 10, top: 20, width: 600, height: 400, rows: 8, columns: 12 };

describe('board coordinate mapper', () => {
  it('maps a board coordinate to the same deterministic rendered position on every call', () => {
    const coordinate = { row: 3, col: 7 };
    const expected = { left: 360, top: 170, width: 50, height: 50, centerX: 385, centerY: 195 };
    expect(mapBoardCoordinateToPosition(coordinate, geometry)).toEqual(expected);
    expect(mapBoardCoordinateToPosition(coordinate, geometry)).toEqual(expected);
  });

  it('maps a pointer position to a board coordinate without applying gameplay filtering', () => {
    expect(mapPointerToBoardCoordinate({ x: 385, y: 195 }, geometry)).toEqual({ row: 3, col: 7 });
    expect(mapPointerToBoardCoordinate({ x: 610, y: 420 }, geometry)).toBeNull();
  });
});
