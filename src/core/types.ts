export interface Coordinate {
  row: number;
  col: number;
}

export type TileType = string;
export type Board = Array<Array<TileType | null>>;

export interface ConnectionPath {
  points: Coordinate[];
  turns: number;
}

export interface MatchCandidate {
  start: Coordinate;
  end: Coordinate;
  path: ConnectionPath;
}

export type GameStatus = 'menu' | 'level-select' | 'loading' | 'playing' | 'paused' | 'won' | 'lost';
export type PauseReason = 'user' | 'visibility' | null;
