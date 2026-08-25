export const BEST_SCORE_KEY = 'open-link.best-score';

export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void; }

export function readBestScore(storage: StorageLike | null): number {
  try {
    const value = Number(storage?.getItem(BEST_SCORE_KEY));
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch { return 0; }
}

export function saveBestScore(storage: StorageLike | null, score: number): boolean {
  try { storage?.setItem(BEST_SCORE_KEY, String(Math.max(0, Math.floor(score)))); return Boolean(storage); }
  catch { return false; }
}
