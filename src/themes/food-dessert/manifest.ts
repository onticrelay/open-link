import { defaultTileImagePath, type ThemeManifest } from '../types';

const tileIds = ['apple-pie', 'blueberry-muffin', 'brownie', 'chocolate-cake', 'chocolate-chip-cookie', 'cinnamon-roll', 'cupcake', 'donut', 'french-fries', 'fruit-tart', 'hamburger', 'ice-cream-cone', 'lemon-tart', 'macaron', 'pancake-stack', 'pepperoni-pizza', 'popsicle', 'pretzel', 'pudding', 'soft-serve', 'strawberry-cake', 'sundae', 'sushi-roll', 'waffle'] as const;
const legacyImageNames: Partial<Record<(typeof tileIds)[number], string>> = { 'chocolate-cake': 'chocolate-cake/cake.png', 'chocolate-chip-cookie': 'chocolate-chip-cookie/cookie.png', cupcake: 'cupcake/cupcake.png', donut: 'donut/donut.png', 'strawberry-cake': 'strawberry-cake/strawberry.png' };

export const foodDessertTheme = {
  id: 'food-dessert', displayName: 'Food Dessert', assetPath: 'assets/tiles/food-dessert/', icon: '🍰', tileIds,
  background: {
    image: 'assets/worlds/dessert/scenes/dessert-world-master.png',
    position: 'center center',
    blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
    overlay: { color: '#b87945', opacity: 0.04 },
  },
  accentColor: '#D58C63',
  imagePath: (tileId: string): string => legacyImageNames[tileId as keyof typeof legacyImageNames] ?? defaultTileImagePath(tileId),
} as const satisfies ThemeManifest;
