import { describe, expect, it } from 'vitest';
import { developerPanelMarkup } from '../src/ui/developer-panel';
import { developerToolsEnabled } from '../src/config/developer';
import { defaultProgress, PROGRESS_KEY } from '../src/core/progression-storage';
import { BEST_SCORE_KEY } from '../src/core/storage';
import { parseDeveloperJump, resetDeveloperProgress, setDeveloperProgressStage } from '../src/core/developer-tools';

describe('developer tools', () => {
  it('requires an explicit build-time development flag', () => {
    expect(developerToolsEnabled('1')).toBe(true);
    expect(developerToolsEnabled(undefined)).toBe(false);
    expect(developerToolsEnabled('true')).toBe(false);
    expect(developerToolsEnabled('0')).toBe(false);
  });

  it('renders no developer panel markup when tools are disabled', () => {
    expect(developerPanelMarkup(true)).toContain('data-testid="developer-panel"');
    expect(developerPanelMarkup(false)).toBe('');
  });

  it('resets every Open-Link progress key to the initial state', () => {
    const values = new Map([[PROGRESS_KEY, 'old'], [BEST_SCORE_KEY, '999']]);
    const progress = resetDeveloperProgress({ getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key) });
    expect(progress).toEqual(defaultProgress());
    expect(JSON.parse(values.get(PROGRESS_KEY)!)).toEqual(defaultProgress());
    expect(values.has(BEST_SCORE_KEY)).toBe(false);
  });

  it('keeps direct stage mutation limited to Jump targets', () => {
    const stage10 = setDeveloperProgressStage(defaultProgress(), 10);
    expect(stage10.currentStage).toBe(10);
    expect(stage10.highestStageReached).toBe(10);
    expect(setDeveloperProgressStage(stage10, stage10.currentStage - 1).currentStage).toBe(9);
    expect(setDeveloperProgressStage(defaultProgress(), 0).currentStage).toBe(1);
  });

  it('exposes useful state actions without retired geometry-study controls', () => {
    const markup = developerPanelMarkup(true);
    expect(markup).toContain('data-testid="developer-win"');
    expect(markup).toContain('data-testid="developer-lose"');
    expect(markup).toContain('data-testid="developer-pause"');
    expect(markup).toContain('data-testid="developer-settings"');
    expect(markup).toContain('data-testid="developer-resume"');
    expect(markup).not.toContain('developer-vertical-study');
    expect(markup).not.toContain('developer-tile-study');
    expect(markup).not.toContain('developer-prev');
    expect(markup).not.toContain('developer-next');
  });

  it('accepts valid jump targets and restores the existing stage for invalid input', () => {
    for (const stage of [1, 10, 100, 500]) expect(parseDeveloperJump(String(stage), 7)).toBe(stage);
    expect(parseDeveloperJump('0', 7)).toBe(1);
    expect(parseDeveloperJump('-2', 7)).toBe(7);
    expect(parseDeveloperJump('abc', 7)).toBe(7);
    expect(parseDeveloperJump(null, 7)).toBe(7);
  });
});
