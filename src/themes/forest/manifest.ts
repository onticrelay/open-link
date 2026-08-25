import type { ThemeManifest } from '../types';

export const forestTheme = {
  id: 'forest', displayName: 'Forest', assetPath: 'assets/tiles/forest/', icon: '🌲',
  tileIds: ['acorn', 'bear', 'bee', 'bird-nest', 'blueberry', 'butterfly', 'deer', 'fern', 'fox', 'hedgehog', 'log', 'maple-leaf', 'mushroom', 'oak-leaf', 'pine-tree', 'pinecone', 'rabbit', 'snail', 'squirrel', 'tree-stump', 'watering-can', 'wildflower', 'wooden-sign', 'owl'],
  background: {
    image: 'assets/worlds/forest/scenes/forest-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
  accentColor: '#5D7C46', loadingQuote: 'Take a quiet walk beneath the trees.',
} as const satisfies ThemeManifest;
