import { describe, expect, it } from 'vitest';
import { COMMON_LAYOUT_POOL, isRareLayout, LAYOUT_POOL, layoutComplexityTier, layoutVisualFamily, RARE_LAYOUT_POOL, selectLayout } from '../src/levels/layout-generator';

describe('Endless layout library selection', () => {
  it('contains a visually diverse 25-layout library with two rare silhouettes', () => {
    expect(LAYOUT_POOL).toHaveLength(25);
    expect(RARE_LAYOUT_POOL).toEqual(['heart', 'star']);
    expect(COMMON_LAYOUT_POOL).toHaveLength(23);
  });

  it('never repeats adjacent layouts across 1,000 Endless rounds', () => {
    const layouts = Array.from({ length: 1000 }, (_, index) => selectLayout(index + 11));
    expect(layouts.every((layout, index) => index === 0 || layout !== layouts[index - 1])).toBe(true);
  });

  it('keeps rare layouts near the intended 7.7% rate while expert stages avoid introductory masks', () => {
    const layouts = Array.from({ length: 1000 }, (_, index) => selectLayout(index + 11));
    const rareCount = layouts.filter(isRareLayout).length;
    expect(rareCount / layouts.length).toBeGreaterThan(.07);
    expect(rareCount / layouts.length).toBeLessThan(.09);
    expect(layouts.every((layout) => ['moderate', 'complex', 'rare'].includes(layoutComplexityTier(layout)))).toBe(true);
  });

  it('makes the first visible Android variety deliberate and family-distinct from Stage 5', () => {
    expect(Array.from({ length: 12 }, (_, index) => selectLayout(index + 1))).toEqual([
      'compact-rectangle', 'compact-rectangle', 'near-full-small-gaps', 'compact-small-gaps', 'cross', 'ring', 'twin-islands', 'diamond-hollow', 'wave', 'zigzag', 'maze', 'four-islands',
    ]);
    const families = Array.from({ length: 16 }, (_, index) => layoutVisualFamily(selectLayout(index + 5)));
    expect(families.every((family, index) => index === 0 || family !== families[index - 1])).toBe(true);
  });
});
