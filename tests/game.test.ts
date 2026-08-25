import { describe, expect, it } from 'vitest';
import { GAME_DURATION_SECONDS, getTimerProgress, initialSessionTransient, initialSettlement, remainingFromDeadline, remainingMillisecondsFromDeadline, scoreMatch, scoreWin, secondsFromMilliseconds, settleGame, canTransition, type Settlement } from '../src/core/game';
import { findAvailableMatch, isBoardCleared } from '../src/core/matches';
import { shuffleRemaining } from '../src/core/shuffle';
import { createSessionTasks, type TimeoutHandle } from '../src/core/session-tasks';
import { readBestScore, saveBestScore, type StorageLike } from '../src/core/storage';
import type { Board, GameStatus } from '../src/core/types';

const board = (...rows: Array<Array<string | null>>): Board => rows;
const counts = (value: Board): string[] => value.flat().filter((tile): tile is string => Boolean(tile)).sort();

describe('available matches', () => {
  it('finds a legal hint pair without changing the board', () => {
    const value = board(['a', null, 'a'], ['b', 'b', null]);
    const snapshot = JSON.stringify(value);
    const match = findAvailableMatch(value);
    expect(match).toMatchObject({ start: { row: 0, col: 0 }, end: { row: 0, col: 2 } });
    expect(match).not.toBeNull();
    expect(value[match!.start.row]![match!.start.col]).toBe('a');
    expect(value[match!.end.row]![match!.end.col]).toBe('a');
    expect(match!.path.points.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(value)).toBe(snapshot);
  });

  it('returns null when no legal pair exists', () => {
    expect(findAvailableMatch(board(['a', 'b'], ['c', 'd']))).toBeNull();
  });

  it('recognizes an empty board as cleared', () => {
    expect(isBoardCleared(board([null, null], [null, null]))).toBe(true);
    expect(isBoardCleared(board([null, 'a']))).toBe(false);
  });
});

describe('shuffleRemaining', () => {
  const value = board(['a', 'b', 'a'], [null, 'b', null]);

  it('preserves tile types and counts', () => {
    const result = shuffleRemaining(value, () => 0.4);
    expect(result.ok && counts(result.board)).toEqual(counts(value));
  });

  it('produces at least one legal pair', () => {
    const result = shuffleRemaining(value, () => 0.4);
    expect(result.ok && findAvailableMatch(result.board)).not.toBeNull();
  });

  it('does not restore removed tiles', () => {
    const result = shuffleRemaining(value, () => 0.4);
    expect(result.ok && result.board[1]?.[0]).toBeNull();
    expect(result.ok && result.board[1]?.[2]).toBeNull();
  });

  it('uses its verified fallback when maxAttempts is zero', () => {
    const result = shuffleRemaining(value, () => 0.4, 0);
    expect(result.ok).toBe(true);
    expect(result.ok && findAvailableMatch(result.board)).not.toBeNull();
  });

  it('handles a fallback layout with no adjacent occupied positions', () => {
    const sparse = board(['a', null, 'b'], [null, null, null], ['a', null, 'b']);
    const result = shuffleRemaining(sparse, () => 0.4, 0);
    expect(result.ok).toBe(true);
    expect(result.ok && counts(result.board)).toEqual(counts(sparse));
    expect(result.ok && findAvailableMatch(result.board)).not.toBeNull();
  });

  it.each([
    ['empty board', board([null, null])],
    ['single tile', board(['a', null])],
    ['no paired types', board(['a', 'b'], ['c', null])],
  ])('returns failure for %s', (_label, input) => {
    expect(shuffleRemaining(input, () => 0.4, 0)).toEqual({ ok: false });
  });
});

describe('game rules', () => {
  it('calculates match and remaining-time scores', () => {
    expect(scoreMatch(200)).toBe(300);
    expect(scoreWin(300, 12)).toBe(420);
  });

  it('uses a five-minute duration and calculates time from a deadline without going negative', () => {
    expect(GAME_DURATION_SECONDS).toBe(300);
    expect(remainingFromDeadline(10_001, 9_000)).toBe(2);
    expect(remainingFromDeadline(9_000, 10_000)).toBe(0);
  });

  it('calculates clamped timer progress for the complete five-minute session', () => {
    expect(getTimerProgress(GAME_DURATION_SECONDS, GAME_DURATION_SECONDS)).toBe(1);
    expect(getTimerProgress(150, GAME_DURATION_SECONDS)).toBe(.5);
    expect(getTimerProgress(0, GAME_DURATION_SECONDS)).toBe(0);
    expect(getTimerProgress(-12, GAME_DURATION_SECONDS)).toBe(0);
    expect(getTimerProgress(400, GAME_DURATION_SECONDS)).toBe(1);
  });

  it('freezes millisecond precision and resumes from the frozen duration', () => {
    const frozen = remainingMillisecondsFromDeadline(10_000, 2_350);
    expect(frozen).toBe(7_650);
    expect(secondsFromMilliseconds(frozen)).toBe(8);
    const resumedDeadline = 50_000 + frozen;
    expect(remainingMillisecondsFromDeadline(resumedDeadline, 51_250)).toBe(6_400);
    expect(secondsFromMilliseconds(6_400)).toBe(7);
    expect(remainingMillisecondsFromDeadline(resumedDeadline, 100_000)).toBe(0);
    expect(getTimerProgress(secondsFromMilliseconds(frozen), GAME_DURATION_SECONDS)).toBeCloseTo(8 / 300);
  });

  it('allows key state transitions and rejects invalid ones', () => {
    expect(canTransition('menu', 'loading')).toBe(true);
    expect(canTransition('level-select', 'loading')).toBe(true);
    expect(canTransition('playing', 'paused')).toBe(true);
    expect(canTransition('paused', 'playing')).toBe(true);
    expect(canTransition('lost', 'loading')).toBe(true);
    expect(canTransition('won', 'loading')).toBe(true);
    expect(canTransition('menu', 'playing')).toBe(false);
    expect(canTransition('menu', 'level-select')).toBe(false);
    expect(canTransition('won', 'paused')).toBe(false);
  });

  it('requires every menu start, including a cached-asset continue, to pass through loading', () => {
    const continuePath: GameStatus[] = ['menu', 'loading', 'playing'];
    expect(continuePath.every((state, index) => index === 0 || canTransition(continuePath[index - 1]!, state))).toBe(true);
    expect(canTransition('menu', 'playing')).toBe(false);
  });

  it('settles a win only once', () => {
    const initial: Settlement = { finished: false, result: null, score: 300, bestScore: 200, newBest: false };
    const first = settleGame(initial, 'won', 12);
    expect(first).toMatchObject({ score: 420, bestScore: 420, newBest: true });
    expect(settleGame(first, 'won', 12)).toEqual(first);
  });

  it('creates a fresh settlement after either completed result', () => {
    const won = settleGame(initialSettlement(200), 'won', 12);
    const nextSettlement = initialSettlement(won.bestScore);
    expect(nextSettlement).toEqual({ finished: false, result: null, score: 0, bestScore: won.bestScore, newBest: false });
    const lost = settleGame(nextSettlement, 'lost', 0);
    const laterSettlement = initialSettlement(lost.bestScore);
    expect(laterSettlement.finished).toBe(false);
    expect(laterSettlement.result).toBeNull();
  });

  it('settles a loss only once and can update the best score', () => {
    const initial: Settlement = { finished: false, result: null, score: 350, bestScore: 200, newBest: false };
    const first = settleGame(initial, 'lost', 20);
    expect(first).toMatchObject({ score: 350, bestScore: 350, newBest: true });
    expect(settleGame(first, 'lost', 20)).toEqual(first);
  });

  it('allows wins and losses to leave an existing higher best unchanged', () => {
    const initial: Settlement = { finished: false, result: null, score: 100, bestScore: 500, newBest: false };
    expect(settleGame(initial, 'won', 10).bestScore).toBe(500);
    expect(settleGame(initial, 'lost', 10).bestScore).toBe(500);
  });

  it('creates clean transient state for a new game', () => {
    expect(initialSessionTransient()).toEqual({ selected: null, hint: null, locked: false, pauseReason: null });
  });
});

describe('session tasks', () => {
  it('prevents cleared tasks from running and keeps new tasks independent', () => {
    let next = 1;
    const callbacks = new Map<number, () => void>();
    const tasks = createSessionTasks(
      (callback) => { const id = next++; callbacks.set(id, callback); return id as unknown as TimeoutHandle; },
      (handle) => { callbacks.delete(handle as unknown as number); },
    );
    let oldRuns = 0;
    tasks.schedule(() => { oldRuns += 1; }, 100);
    tasks.clear();
    callbacks.forEach((callback) => callback());
    expect(oldRuns).toBe(0);

    let newRuns = 0;
    const handle = tasks.schedule(() => { newRuns += 1; }, 100);
    callbacks.get(handle as unknown as number)?.();
    expect(newRuns).toBe(1);
    expect(tasks.size).toBe(0);
  });
});

describe('best score storage adapter', () => {
  it('serializes and reads a best score', () => {
    const data = new Map<string, string>();
    const storage: StorageLike = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); } };
    expect(saveBestScore(storage, 1234)).toBe(true);
    expect(readBestScore(storage)).toBe(1234);
  });

  it('survives unavailable storage', () => {
    const failing: StorageLike = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(readBestScore(failing)).toBe(0);
    expect(saveBestScore(failing, 100)).toBe(false);
  });
});
