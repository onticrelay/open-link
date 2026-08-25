export interface SVGIconProps { readonly src: string; readonly label: string; readonly className?: string; }

/** Uses the approved SVG asset as a CSS mask so its `currentColor` palette follows the component. */
export function createSVGIcon({ src, label, className = '' }: SVGIconProps): HTMLSpanElement {
  const icon = document.createElement('span');
  icon.className = `ui-svg-icon ${className}`.trim();
  icon.setAttribute('role', 'img');
  icon.setAttribute('aria-label', label);
  if (icon.style?.setProperty) icon.style.setProperty('--icon-src', `url("${src}")`);
  else icon.setAttribute('style', `--icon-src:url("${src}")`);
  return icon;
}
