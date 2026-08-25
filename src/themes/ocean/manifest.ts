import type { ThemeManifest } from '../types';

export const oceanTheme = {
  id: 'ocean', displayName: 'Ocean', assetPath: 'assets/tiles/ocean/', icon: '🌊',
  tileIds: ['anchor', 'boat', 'buoy', 'clam', 'coral', 'crab', 'dolphin', 'fish', 'jellyfish', 'lifebuoy', 'lobster', 'message-bottle', 'octopus', 'pearl', 'pufferfish', 'sea-star', 'sea-turtle', 'seahorse', 'seashell', 'shark', 'ship-wheel', 'snorkel', 'treasure-chest', 'whale'],
  background: {
    image: 'assets/worlds/ocean/scenes/ocean-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
  accentColor: '#3D8EC9', loadingQuote: 'Listen to the waves.',
} as const satisfies ThemeManifest;
