import { describe, expect, it } from 'vitest';
import { getDifficultyProfile } from '../src/levels/difficulty-generator';
import { getStageDefinition, INTRO_STAGES, MATURE_LAYOUT_POOL, nextStageSeed } from '../src/levels/level-config';
import { RARE_LAYOUT_POOL, isRareLayout } from '../src/levels/layout-generator';
import { estimateStageDifficulty } from '../src/levels/level-generator';

describe('difficulty and layout generators', () => {
  it('uses a smooth introductory ramp independent of layout', () => {
    expect(INTRO_STAGES.map(({ tileCount, adjacencyBias }) => [tileCount, Number(adjacencyBias.toFixed(3))])).toEqual([[24,.92],[32,.886],[40,.852],[48,.818]]);
    const scores = INTRO_STAGES.map(estimateStageDifficulty);
    expect(scores.slice(1).every((score, index) => score > scores[index]!)).toBe(true);
  });

  it('starts unmistakable visual layout variation at Stage 5 without binding it to the numeric curve', () => {
    let seed = 12345;
    const stages = Array.from({ length: 100 }, (_, index) => {
      const stage = index + 5;
      const definition = getStageDefinition(stage, seed);
      seed = nextStageSeed(seed, stage + 1);
      return definition;
    });
    expect(new Set(stages.map((stage) => stage.layoutTemplate)).size).toBeGreaterThan(3);
    expect(stages.every((stage, index) => index === 0 || stage.layoutTemplate !== stages[index - 1]!.layoutTemplate)).toBe(true);
  });

  it('keeps adjacency bias non-increasing into the expert plateau', () => {
    const biases = Array.from({ length: 100 }, (_, index) => getStageDefinition(index + 1, 77).adjacencyBias);
    expect(biases.slice(1).every((bias, index) => bias <= biases[index]!)).toBe(true);
  });

  it('uses deterministic even pair distributions after Stage 10', () => {
    for (let stage = 11; stage <= 110; stage += 1) {
      const definition = getStageDefinition(stage, 12345);
      expect(getDifficultyProfile(stage, 12345).tileCount).toBe(definition.tileCount);
      expect(definition.tileCount % 2).toBe(0);
      expect(definition.pairGroupSizes.reduce((sum, count) => sum + count, 0)).toBe(definition.tileCount);
      expect(definition.pairGroupSizes.every((count) => count === 2 || count === 4)).toBe(true);
      expect(definition.uniqueTileTypes).toBe(definition.pairGroupSizes.length);
      expect(definition.uniqueTileTypes).toBeLessThanOrEqual(24);
    }
  });

  it('keeps rare layouts in the expert library without reintroducing introductory layouts', () => {
    // Stages 1–12 are an intentionally authored onboarding sequence. Endless
    // scheduling remains the evenly rotating shared library after that phase.
    const layouts = Array.from({ length: 100 }, (_, index) => getStageDefinition(index + 26, 54321).layoutTemplate);
    expect(layouts.every((layout) => MATURE_LAYOUT_POOL.includes(layout))).toBe(true);
    expect(layouts.filter(isRareLayout)).toHaveLength(RARE_LAYOUT_POOL.length * 4);
  });

  it('is deterministic for a persisted seed and derives a safe next seed', () => {
    for (const stage of [3, 11, 20, 50, 1000, 100000]) expect(getStageDefinition(stage, 12345)).toEqual(getStageDefinition(stage, 12345));
    expect(nextStageSeed(123, 9)).toBe(nextStageSeed(123, 9));
    expect(nextStageSeed(123, 9)).not.toBe(123);
  });
});
