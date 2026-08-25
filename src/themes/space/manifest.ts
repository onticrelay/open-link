import type { ThemeManifest } from '../types';

export const spaceTheme = {
  id: 'space', displayName: 'Space', assetPath: 'assets/tiles/space/', icon: '🚀',
  tileIds: ['alien', 'astronaut', 'black-hole', 'comet', 'control-panel', 'earth', 'galaxy', 'jupiter', 'mars', 'meteor', 'moon', 'nebula', 'planet-ring', 'radar', 'rocket', 'satellite', 'saturn', 'space-helmet', 'space-station', 'star', 'sun', 'telescope', 'ufo', 'venus'],
  background: {
    image: 'assets/worlds/speace/scenes/speace-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
} as const satisfies ThemeManifest;
