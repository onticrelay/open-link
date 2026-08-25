import { describe, expect, it } from 'vitest';
import { createParticleSpecs } from '../src/ui/particles';

describe('particle specifications', () => {
  it('creates compact match particles within the approved visual range', () => {
    const specs = createParticleSpecs(8, () => .5);
    expect(specs).toHaveLength(8);
    expect(specs.every((spec) => spec.distance >= 15 && spec.distance <= 40)).toBe(true);
    expect(specs.every((spec) => spec.size >= 4 && spec.size <= 8)).toBe(true);
    expect(new Set(specs.map((spec) => spec.tone))).toEqual(new Set(['cream', 'gold', 'cyan', 'orange']));
  });

  it('supports the twenty particles used by the single win feedback pass', () => {
    expect(createParticleSpecs(20, () => .25)).toHaveLength(20);
  });
});
