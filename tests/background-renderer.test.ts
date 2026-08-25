import { describe, expect, it } from 'vitest';
import { backgroundImageUrl } from '../src/ui/background-renderer';

describe('World background asset resolution', () => {
  it('resolves Forest artwork through the configured deployment base', () => {
    expect(backgroundImageUrl('assets/worlds/forest/scenes/forest-world-master.png', '/games/open-link/'))
      .toBe('/games/open-link/assets/worlds/forest/scenes/forest-world-master.png');
  });

  it('rejects absolute and traversing manifest paths', () => {
    expect(() => backgroundImageUrl('/assets/world.png', '/games/open-link/')).toThrow('Invalid World background path');
    expect(() => backgroundImageUrl('../world.png', '/games/open-link/')).toThrow('Invalid World background path');
  });
});
