import Assets from '../assets';
import { buttonSystemAssets, type ButtonSize, type ButtonStyleVariant, type ButtonTheme } from '../button-system';
import { createSVGIcon } from './SVGIcon';
import { createUILabel } from './UILabel';

export interface UIButtonProps {
  readonly label?: string; readonly icon?: keyof typeof Assets.icons; readonly iconSrc?: string; readonly iconPosition?: 'left' | 'right'; readonly theme?: ButtonTheme; readonly variant?: ButtonStyleVariant; readonly size?: ButtonSize;
  readonly testId?: string; readonly disabled?: boolean; readonly ariaLabel?: string; readonly type?: 'button' | 'submit' | 'reset'; readonly onClick?: () => void; readonly className?: string; readonly fullWidth?: boolean; readonly iconOnly?: boolean;
}

/** Painted shell, icon slot, and label slot share one accessible button container. */
export function createUIButton({ label, icon, iconSrc, iconPosition = 'left', theme = 'primary', variant = 'menu', size = 'medium', testId, disabled = false, ariaLabel, type = 'button', onClick, className = '', fullWidth = false, iconOnly = false }: UIButtonProps): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = type; button.className = `ol-button ol-button--${theme} ol-button--${variant} ol-button--${size}${iconPosition === 'right' ? ' ol-button--icon-right' : ''}${iconOnly ? ' ol-button--icon-only' : ''}${fullWidth ? ' ol-button--full-width' : ''} ${className}`.trim(); button.disabled = disabled;
  if (testId) button.dataset.testid = testId;
  if (ariaLabel) button.setAttribute('aria-label', ariaLabel);
  const surfaceAsset = variant === 'toolbar' ? buttonSystemAssets.toolbarSurface : theme === 'ghost' ? buttonSystemAssets.outlineSurface : buttonSystemAssets.baseSurface;
  const shell = document.createElement('span'); shell.className = 'ol-button__surface';
  if (shell.style?.setProperty) shell.style.setProperty('--ol-button-surface', `url("${surfaceAsset}")`);
  else shell.setAttribute('style', `--ol-button-surface:url("${surfaceAsset}")`);
  button.append(shell);
  const content = document.createElement('span'); content.className = 'ol-button__content';
  const resolvedIcon = iconSrc ?? (icon ? Assets.icons[icon] : undefined);
  if (resolvedIcon) content.append(createSVGIcon({ src: resolvedIcon, label: '', className: 'ol-button__icon', }));
  if (label) content.append(createUILabel(label, 'ol-button__label'));
  button.append(content);
  if (onClick) button.addEventListener('click', onClick);
  return button;
}
