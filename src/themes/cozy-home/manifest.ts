import type { ThemeManifest } from '../types';

export const cozyHomeTheme = {
  id: 'cozy-home', displayName: 'Cozy Home', assetPath: 'assets/tiles/cozy-home/', icon: '🏠',
  tileIds: ['armchair', 'blanket', 'book', 'bookshelf', 'candle', 'clock', 'coffee-mug', 'cushion', 'fireplace', 'flower-vase', 'framed-picture', 'house-plant', 'key', 'lamp', 'letter', 'radio', 'record-player', 'rug', 'slippers', 'sofa', 'teapot', 'umbrella-stand', 'wall-shelf', 'window'],
  background: {
    image: 'assets/worlds/cozy/scenes/cozy-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
} as const satisfies ThemeManifest;
