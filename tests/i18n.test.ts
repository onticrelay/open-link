import { describe, expect, it } from 'vitest';
import { localeFromBrowser, locales, t, translationMessages } from '../src/i18n';
import { readSettings, saveSettings } from '../src/core/settings-storage';
import type { StorageLike } from '../src/core/storage';

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const values = new Map(Object.entries(initial));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); } };
}

describe('localization', () => {
  it('supports exactly English and Simplified Chinese with matching keys', () => {
    expect(locales).toEqual(['en', 'zh-CN']);
    expect(Object.keys(translationMessages.en).sort()).toEqual(Object.keys(translationMessages['zh-CN']).sort());
  });

  it('interpolates translated dynamic values and rejects missing values', () => {
    expect(t('en', 'result.stageComplete', { stage: 120 })).toBe('Stage 120 Complete!');
    expect(t('zh-CN', 'result.stageComplete', { stage: 120 })).toBe('第 120 关完成！');
    expect(() => t('en', 'result.stageComplete')).toThrow('Missing interpolation value');
  });

  it('uses browser language only when no saved setting exists', () => {
    expect(readSettings(memoryStorage(), 'zh-SG').language).toBe('zh-CN');
    expect(readSettings(memoryStorage(), 'en-GB').language).toBe('en');
    const storage = memoryStorage({ 'open-link.settings': JSON.stringify({ language: 'en', musicVolume: 30, soundVolume: 40 }) });
    expect(readSettings(storage, 'zh-CN').language).toBe('en');
  });

  it('restores a saved language preference', () => {
    const storage = memoryStorage();
    expect(saveSettings(storage, { language: 'zh-CN', musicVolume: 10, soundVolume: 20 })).toBe(true);
    expect(readSettings(storage, 'en-US')).toEqual({ language: 'zh-CN', musicVolume: 10, soundVolume: 20 });
  });

  it('maps Chinese browser language variants to Simplified Chinese', () => {
    expect(localeFromBrowser('zh')).toBe('zh-CN');
    expect(localeFromBrowser('zh-CN')).toBe('zh-CN');
  });
});
