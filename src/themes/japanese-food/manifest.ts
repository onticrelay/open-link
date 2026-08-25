import type { ThemeManifest } from '../types';

export const japaneseFoodTheme = {
  id: 'japanese-food', displayName: 'Japanese Food', assetPath: 'assets/tiles/japanese-food/', icon: '🍣',
  tileIds: ['bento', 'chopsticks', 'curry-rice', 'dango', 'dorayaki', 'ebi-sushi', 'edamame', 'green-tea', 'gyoza', 'matcha', 'miso-soup', 'mochi', 'onigiri', 'ramen', 'salmon-sushi', 'soy-sauce', 'sushi', 'taiyaki', 'takoyaki', 'tamagoyaki', 'teacup', 'tempura', 'udon', 'yakitori'],
  background: {
    image: 'assets/worlds/japan/scenes/japan-world-master.png?v=20260723-161708',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
} as const satisfies ThemeManifest;
