import type { StorageLike } from './storage';
import { nextStageSeed, stageHash } from '../levels/level-config';

export const PROGRESS_KEY = 'open-link.progress';
export const PROGRESS_SCHEMA_VERSION = 2;
export const INITIAL_INVENTORY = 10;
export const DEFAULT_STAGE_SEED = 0x51f15e;

export interface PlayerProgress {
  schemaVersion: 2;
  currentStage: number;
  highestStageReached: number;
  totalStagesCompleted: number;
  currentStageSeed: number;
  stageBestScores: Record<string, number>;
  matureBestScore: number;
  hintInventory: number;
  shuffleInventory: number;
  lastDailyRewardDate: string | null;
}
export interface StageCompletionResult { progress: PlayerProgress; advanced: boolean; dailyRewardGranted: boolean; }

const integer = (value: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER): number => typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.floor(value))) : fallback;
const scores = (value: unknown): Record<string, number> => { if (!value || typeof value !== 'object' || Array.isArray(value)) return {}; return Object.fromEntries(Object.entries(value).filter(([key]) => /^[1-6]$/.test(key)).map(([key, score]) => [key, integer(score, 0, 0)])); };
const dateValue = (value: unknown): string | null => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;

export function defaultProgress(): PlayerProgress { return { schemaVersion: 2, currentStage: 1, highestStageReached: 1, totalStagesCompleted: 0, currentStageSeed: DEFAULT_STAGE_SEED, stageBestScores: {}, matureBestScore: 0, hintInventory: INITIAL_INVENTORY, shuffleInventory: INITIAL_INVENTORY, lastDailyRewardDate: null }; }

export function normalizeProgress(value: unknown): PlayerProgress {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {}; const currentStage = integer(raw.currentStage, 1, 1);
  return { schemaVersion: 2, currentStage, highestStageReached: Math.max(currentStage, integer(raw.highestStageReached, currentStage, 1)), totalStagesCompleted: integer(raw.totalStagesCompleted, 0, 0), currentStageSeed: integer(raw.currentStageSeed, DEFAULT_STAGE_SEED, 0, 0xffffffff), stageBestScores: scores(raw.stageBestScores), matureBestScore: integer(raw.matureBestScore, 0, 0), hintInventory: integer(raw.hintInventory, INITIAL_INVENTORY, 0), shuffleInventory: integer(raw.shuffleInventory, INITIAL_INVENTORY, 0), lastDailyRewardDate: dateValue(raw.lastDailyRewardDate) };
}

export function migrateV1(value: unknown): PlayerProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaultProgress(); const raw = value as Record<string, unknown>;
  const unlocked = integer(raw.highestUnlockedLevel, 1, 1, 10); const selected = integer(raw.lastSelectedLevel, 1, 1, 10); const stars = raw.levelStars && typeof raw.levelStars === 'object' && !Array.isArray(raw.levelStars) ? raw.levelStars as Record<string, unknown> : {};
  let currentStage = Math.max(unlocked, selected); if (integer(stars['10'], 0, 0, 3) > 0) currentStage = 11;
  const oldScores = raw.levelBestScores && typeof raw.levelBestScores === 'object' ? raw.levelBestScores as Record<string, unknown> : {};
  const stageBestScores = scores(oldScores); const matureBestScore = Math.max(0, ...Object.entries(oldScores).filter(([key]) => Number(key) >= 7 && Number(key) <= 10).map(([, score]) => integer(score, 0, 0)));
  return normalizeProgress({ currentStage, highestStageReached: currentStage, totalStagesCompleted: Object.values(stars).filter((star) => integer(star, 0, 0, 3) > 0).length, currentStageSeed: stageHash(currentStage, DEFAULT_STAGE_SEED), stageBestScores, matureBestScore, hintInventory: raw.hintInventory, shuffleInventory: raw.shuffleInventory, lastDailyRewardDate: raw.lastDailyRewardDate });
}

export function parseProgress(value: unknown): PlayerProgress { const raw = value as { schemaVersion?: unknown } | null; return raw?.schemaVersion === 2 ? normalizeProgress(value) : raw?.schemaVersion === 1 ? migrateV1(value) : defaultProgress(); }
export function readProgress(storage: StorageLike | null): PlayerProgress { try { const raw = storage?.getItem(PROGRESS_KEY); const progress = raw ? parseProgress(JSON.parse(raw)) : defaultProgress(); if (raw) saveProgress(storage, progress); return progress; } catch { return defaultProgress(); } }
export function saveProgress(storage: StorageLike | null, progress: PlayerProgress): boolean { try { storage?.setItem(PROGRESS_KEY, JSON.stringify(normalizeProgress(progress))); return Boolean(storage); } catch { return false; } }

export function localDateKey(date = new Date()): string { const year = date.getFullYear(); const month = String(date.getMonth() + 1).padStart(2, '0'); const day = String(date.getDate()).padStart(2, '0'); return `${year}-${month}-${day}`; }
export function starsForRemaining(remaining: number, thresholds: { twoStarsRemainingSeconds: number; threeStarsRemainingSeconds: number }): number { return remaining >= thresholds.threeStarsRemainingSeconds ? 3 : remaining >= thresholds.twoStarsRemainingSeconds ? 2 : 1; }
export function bestScoreForStage(progress: PlayerProgress, stage: number): number { return stage >= 7 ? progress.matureBestScore : progress.stageBestScores[String(stage)] ?? 0; }

export function completeStage(progress: PlayerProgress, stageNumber: number, score: number, dateKey: string): StageCompletionResult {
  const normalized = normalizeProgress(progress); if (stageNumber !== normalized.currentStage) return { progress: normalized, advanced: false, dailyRewardGranted: false };
  const dailyRewardGranted = normalized.lastDailyRewardDate !== dateKey; const nextStage = normalized.currentStage + 1;
  const stageBestScores = stageNumber < 7 ? { ...normalized.stageBestScores, [String(stageNumber)]: Math.max(normalized.stageBestScores[String(stageNumber)] ?? 0, integer(score, 0, 0)) } : normalized.stageBestScores;
  const next = normalizeProgress({ ...normalized, currentStage: nextStage, highestStageReached: Math.max(normalized.highestStageReached, nextStage), totalStagesCompleted: normalized.totalStagesCompleted + 1, currentStageSeed: nextStageSeed(normalized.currentStageSeed, nextStage), stageBestScores, matureBestScore: stageNumber >= 7 ? Math.max(normalized.matureBestScore, integer(score, 0, 0)) : normalized.matureBestScore, hintInventory: normalized.hintInventory + (dailyRewardGranted ? 1 : 0), shuffleInventory: normalized.shuffleInventory + (dailyRewardGranted ? 1 : 0), lastDailyRewardDate: dailyRewardGranted ? dateKey : normalized.lastDailyRewardDate });
  return { progress: next, advanced: true, dailyRewardGranted };
}

export type ResourceKind = 'hint' | 'shuffle'; export interface Allowance { free: number; }
export function availableResource(progress: PlayerProgress, allowance: Allowance, kind: ResourceKind): number { return allowance.free + (kind === 'hint' ? progress.hintInventory : progress.shuffleInventory); }
export function consumeResource(progress: PlayerProgress, allowance: Allowance, kind: ResourceKind): { ok: boolean; progress: PlayerProgress; allowance: Allowance } { if (allowance.free > 0) return { ok: true, progress, allowance: { free: allowance.free - 1 } }; const key = kind === 'hint' ? 'hintInventory' : 'shuffleInventory'; if (progress[key] <= 0) return { ok: false, progress, allowance }; return { ok: true, progress: { ...progress, [key]: progress[key] - 1 }, allowance }; }
