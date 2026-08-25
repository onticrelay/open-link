import { mapOuterBoardCoordinate, type OuterBoardGeometry } from './coordinate-mapper';
import type { Coordinate } from '../core/types';

export type PathOverlaySize = OuterBoardGeometry;

/** @deprecated Use the shared coordinate mapper for new board composition. */
export function mapOuterPathCoordinate(point: Coordinate, geometry: PathOverlaySize): Coordinate {
  return mapOuterBoardCoordinate(point, geometry);
}
