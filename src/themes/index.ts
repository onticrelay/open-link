import { artStudioTheme } from './art-studio/manifest';
import { coffeeShopTheme } from './coffee-shop/manifest';
import { cozyHomeTheme } from './cozy-home/manifest';
import { foodDessertTheme } from './food-dessert/manifest';
import { forestTheme } from './forest/manifest';
import { japaneseFoodTheme } from './japanese-food/manifest';
import { oceanTheme } from './ocean/manifest';
import { spaceTheme } from './space/manifest';

export { tileImagePath, type ThemeManifest } from './types';

export const allThemes = [foodDessertTheme, japaneseFoodTheme, coffeeShopTheme, forestTheme, oceanTheme, cozyHomeTheme, spaceTheme, artStudioTheme] as const;
export type Theme = (typeof allThemes)[number];
export type ThemeId = Theme['id'];
