import { defaultProgress, PROGRESS_KEY, saveProgress, type PlayerProgress } from './progression-storage';
import { BEST_SCORE_KEY, type StorageLike } from './storage';
import { stageHash } from '../levels/level-config';

export function clampDeveloperStage(value: number): number { return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1; }
export function parseDeveloperJump(input: string | null, currentStage: number): number {
  if (input === null || !/^\s*\d+\s*$/.test(input)) return currentStage;
  return clampDeveloperStage(Number(input));
}

export function setDeveloperProgressStage(progress: PlayerProgress, requestedStage: number): PlayerProgress {
  const currentStage = clampDeveloperStage(requestedStage);
  return { ...progress, currentStage, highestStageReached: Math.max(progress.highestStageReached, currentStage), currentStageSeed: stageHash(currentStage, progress.currentStageSeed) };
}

export function resetDeveloperProgress(storage: StorageLike | null): PlayerProgress {
  try { storage?.removeItem?.(PROGRESS_KEY); storage?.removeItem?.(BEST_SCORE_KEY); } catch { /* Storage can be unavailable. */ }
  const progress = defaultProgress(); saveProgress(storage, progress);
  return progress;
}
