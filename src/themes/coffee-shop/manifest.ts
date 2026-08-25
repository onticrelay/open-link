import type { ThemeManifest } from '../types';

export const coffeeShopTheme = {
  id: 'coffee-shop', displayName: 'Coffee Shop', assetPath: 'assets/tiles/coffee-shop/', icon: '☕',
  tileIds: ['americano', 'bagel', 'brownie', 'cappuccino', 'cheesecake', 'cinnamon-roll', 'coffee-beans', 'coffee-grinder', 'coffee-pot', 'cookie', 'croissant', 'espresso', 'eggs-benedict', 'french-press', 'jam-jar', 'latte', 'menu-board', 'milk', 'mocha', 'muffin', 'sugar-cube', 'takeaway-cup', 'tea', 'waffle'],
  background: {
    image: 'assets/worlds/coffee/scenes/coffee-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
} as const satisfies ThemeManifest;
