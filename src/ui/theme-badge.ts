import type { AssetRef, ThemeBadgeView } from './ui-contracts';

export interface ThemeBadgeProps extends ThemeBadgeView {}

function appendIcon(container: HTMLElement, icon: ThemeBadgeView['icon']): void {
  if (typeof icon === 'string') {
    const glyph = document.createElement('span');
    glyph.className = 'ui-theme-badge__icon';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = icon;
    container.append(glyph);
    return;
  }

  const image = document.createElement('img');
  image.className = 'ui-theme-badge__icon';
  image.src = (icon as AssetRef).url;
  image.alt = '';
  image.setAttribute('aria-hidden', 'true');
  container.append(image);
}

/** Renders the already-resolved active-theme display data. */
export function createThemeBadge(props: ThemeBadgeProps): HTMLElement {
  const badge = document.createElement('div');
  badge.className = 'ui-theme-badge';
  badge.dataset.themeId = props.themeId;
  badge.style.setProperty('--theme-badge-accent', `var(${props.accentToken})`);
  appendIcon(badge, props.icon);
  const label = document.createElement('span');
  label.className = 'ui-theme-badge__label';
  label.textContent = props.label;
  badge.append(label);
  return badge;
}
