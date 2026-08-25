import type { ThemeManifest } from '../types';

export const artStudioTheme = {
  id: 'art-studio', displayName: 'Art Studio', assetPath: 'assets/tiles/art-studio/', icon: '🎨',
  tileIds: ['artist-apron', 'brush-holder', 'canvas', 'ceramic-palette', 'cleaning-rag', 'color-wheel', 'desk-lamp', 'drawing-board', 'easel', 'eraser', 'fountain-pen', 'glue-bottle', 'ink-bottle', 'masking-tape', 'paint-brush', 'paint-bucket', 'paint-palette', 'paint-tube', 'pencil', 'pencil-sharpener', 'scissors', 'sketchbook', 'spray-bottle', 'watercolor-set'],
  background: {
    image: 'assets/worlds/art/scenes/art-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
  loadingQuote: 'Every masterpiece begins with a sketch.',
} as const satisfies ThemeManifest;
