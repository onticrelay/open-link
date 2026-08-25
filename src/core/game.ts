import type { Coordinate, GameStatus, MatchCandidate, PauseReason } from './types';

export const GAME_DURATION_SECONDS = 300;
export const HINT_LIMIT = 3;
export const SHUFFLE_LIMIT = 3;
export const MATCH_SCORE = 100;
export const TIMER_TICK_MS = 250;
export const INVALID_FEEDBACK_MS = 260;
export const MATCH_PATH_MS = 320;
export const HINT_HIGHLIGHT_MS = 900;

export const scoreMatch = (score: number): number => score + MATCH_SCORE;
export const scoreWin = (score: number, remainingSeconds: number): number => score + remainingSeconds * 10;
export const remainingFromDeadline = (deadline: number, now: number): number =>
  Math.max(0, Math.ceil((deadline - now) / 1000));
export const remainingMillisecondsFromDeadline = (deadline: number, now: number): number =>
  Math.max(0, deadline - now);
export const secondsFromMilliseconds = (remainingMs: number): number =>
  Math.max(0, Math.ceil(remainingMs / 1000));
export const getTimerProgress = (remainingSeconds: number, durationSeconds: number): number => {
  if (durationSeconds <= 0) return 0;
  return Math.min(1, Math.max(0, remainingSeconds / durationSeconds));
};

export function canTransition(from: GameStatus, to: GameStatus): boolean {
  const transitions: Record<GameStatus, GameStatus[]> = {
    menu: ['loading'],
    'level-select': ['loading', 'menu'],
    loading: ['playing', 'paused', 'menu'],
    playing: ['paused', 'won', 'lost', 'menu'],
    paused: ['loading', 'playing', 'menu'],
    won: ['loading', 'playing', 'menu'],
    lost: ['loading', 'playing', 'menu'],
  };
  return transitions[from].includes(to);
}

export interface Settlement {
  finished: boolean;
  result: 'won' | 'lost' | null;
  score: number;
  bestScore: number;
  newBest: boolean;
}

export const initialSettlement = (bestScore: number): Settlement =>
  ({ finished: false, result: null, score: 0, bestScore, newBest: false });

export function settleGame(
  settlement: Settlement,
  result: 'won' | 'lost',
  remainingSeconds: number,
): Settlement {
  if (settlement.finished) return settlement;
  const score = result === 'won' ? scoreWin(settlement.score, remainingSeconds) : settlement.score;
  return { finished: true, result, score, bestScore: Math.max(settlement.bestScore, score), newBest: score > settlement.bestScore };
}

export interface SessionTransient {
  selected: Coordinate | null;
  hint: MatchCandidate | null;
  locked: boolean;
  pauseReason: PauseReason;
}

export function initialSessionTransient(): SessionTransient {
  return { selected: null, hint: null, locked: false, pauseReason: null };
}
