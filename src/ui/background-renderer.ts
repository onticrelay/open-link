import type { WorldBackground } from '../themes/types';

/**
 * Renders World artwork in a self-contained layer beneath gameplay chrome.
 *
 * The source image is drawn once as a sharp cover layer, then a few cached CSS
 * filter layers are softly masked over it. This produces a vertical depth cue
 * without repainting canvas pixels or ever filtering the board, HUD, or effects.
 */
export interface BackgroundRenderer {
  readonly element: HTMLElement;
  update(background: WorldBackground | undefined): void;
}

const DEFAULT_BLUR = { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 } as const;

const normalizedBase = (base: string): string => base.endsWith('/') ? base : `${base}/`;

/** Resolves a public World asset against Vite's configured deployment base. */
export function backgroundImageUrl(image: string, baseUrl = import.meta.env.BASE_URL): string {
  if (image.startsWith('/') || image.includes('..')) throw new Error(`Invalid World background path: ${image}`);
  return `${normalizedBase(baseUrl)}${image}`;
}

function cssUrl(path: string): string {
  return `url("${path.replaceAll('"', '%22')}")`;
}

export function createBackgroundRenderer(initial?: WorldBackground): BackgroundRenderer {
  const element = document.createElement('div');
  element.className = 'world-background';
  element.setAttribute('aria-hidden', 'true');
  element.innerHTML = `
    <div class="world-background__image world-background__image--base"></div>
    <div class="world-background__image world-background__image--distant"></div>
    <div class="world-background__image world-background__image--middle"></div>
    <div class="world-background__image world-background__image--board"></div>
    <div class="world-background__atmosphere"></div>`;

  const update = (background: WorldBackground | undefined): void => {
    const blur = background?.blur ?? DEFAULT_BLUR;
    element.hidden = !background;
    if (!background) return;

    element.style.setProperty('--world-background-image', cssUrl(backgroundImageUrl(background.image)));
    element.style.setProperty('--world-background-position', background.position ?? 'center center');
    element.style.setProperty('--world-background-blur-top', `${blur.topPx}px`);
    element.style.setProperty('--world-background-blur-middle', `${blur.upperMiddlePx}px`);
    element.style.setProperty('--world-background-blur-board', `${blur.boardAreaPx}px`);
    element.style.setProperty('--world-background-overlay-color', background.overlay?.color ?? 'transparent');
    element.style.setProperty('--world-background-overlay-opacity', String(background.overlay?.opacity ?? 0));
  };

  update(initial);
  return { element, update };
}
