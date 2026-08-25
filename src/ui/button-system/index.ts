import baseSurface from '../../../art/ui/button-system-v1/svg/button-base.svg';
import outlineSurface from '../../../art/ui/button-system-v1/svg/button-outline.svg';
import toolbarSurface from '../../../art/ui/button-system-v1/svg/button-toolbar-base.svg';

export const buttonSystemAssets = { baseSurface, outlineSurface, toolbarSurface } as const;
export type ButtonTheme = 'primary' | 'secondary' | 'warning' | 'danger' | 'ghost';
export type ButtonSize = 'small' | 'medium' | 'large';
/** Structural treatments are independent from semantic button colors. */
export type ButtonStyleVariant = 'menu' | 'toolbar';
