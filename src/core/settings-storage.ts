import type { StorageLike } from './storage';
import { localeFromBrowser, type Locale } from '../i18n';

export const SETTINGS_KEY = 'open-link.settings';
export const DEFAULT_SETTINGS = { musicVolume: 70, soundVolume: 70, language: 'en' } as const;
export type GameSettings = { musicVolume: number; soundVolume: number; language: Locale };

const volume = (value: unknown, fallback: number): number => typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : fallback;
export function normalizeSettings(value: unknown, fallbackLanguage: Locale = DEFAULT_SETTINGS.language): GameSettings { const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {}; return { musicVolume: volume(raw.musicVolume, DEFAULT_SETTINGS.musicVolume), soundVolume: volume(raw.soundVolume, DEFAULT_SETTINGS.soundVolume), language: raw.language === 'en' || raw.language === 'zh-CN' ? raw.language : fallbackLanguage }; }
export function readSettings(storage: StorageLike | null, browserLanguage?: string): GameSettings { const fallbackLanguage = localeFromBrowser(browserLanguage); try { const saved = storage?.getItem(SETTINGS_KEY); return saved === null || saved === undefined ? normalizeSettings(null, fallbackLanguage) : normalizeSettings(JSON.parse(saved), fallbackLanguage); } catch { return normalizeSettings(null, fallbackLanguage); } }
export function saveSettings(storage: StorageLike | null, settings: GameSettings): boolean { try { storage?.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(settings))); return Boolean(storage); } catch { return false; } }
