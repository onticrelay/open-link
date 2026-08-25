import type { AmbientEffects, BackgroundCoverMap, SourceRect } from './types';
import { createSunlightAtmosphere } from './SunlightAtmosphere';

const SOURCE = { width: 1672, height: 941 } as const;

export function createAmbientEffects(host: HTMLElement): AmbientEffects {
  const element = document.createElement('div'); element.className = 'ambient-effects'; element.setAttribute('aria-hidden', 'true');
  element.innerHTML = '<div class="ambient-effects__back"></div><div class="ambient-effects__overlay"></div>';
  const sunlight = createSunlightAtmosphere(element.querySelector<HTMLElement>('.ambient-effects__overlay')!, (rect) => mapBackgroundRectToViewport(rect));
  let initialized = false; let active = false; let destroyed = false; let cover: BackgroundCoverMap = { scale: 1, offsetX: 0, offsetY: 0, width: 0, height: 0 };
  const update = () => { const rect = host.getBoundingClientRect(); const scale = Math.max(rect.width / SOURCE.width, rect.height / SOURCE.height); cover = { scale, offsetX: (rect.width - SOURCE.width * scale) / 2, offsetY: (rect.height - SOURCE.height * scale) / 2, width: rect.width, height: rect.height }; sunlight.updateLayout(); };
  const pauseForVisibility = () => { if (document.hidden) pause(); else if (active) resume(); };
  const init = () => { if (initialized || destroyed) return; initialized = true; host.prepend(element); update(); window.addEventListener('resize', update); window.addEventListener('orientationchange', update); document.addEventListener('visibilitychange', pauseForVisibility); };
  const start = () => { init(); if (destroyed) return; active = true; element.dataset.state = document.hidden ? 'paused' : 'running'; sunlight.start(); };
  const pause = () => { if (!initialized) return; element.dataset.state = 'paused'; sunlight.pause(); };
  const resume = () => { if (!initialized || !active || document.hidden) return; element.dataset.state = 'running'; sunlight.resume(); };
  const destroy = () => { if (destroyed) return; destroyed = true; active = false; sunlight.destroy(); window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update); document.removeEventListener('visibilitychange', pauseForVisibility); element.remove(); };
  const mapBackgroundRectToViewport = (rect: SourceRect) => new DOMRect(cover.offsetX + rect.x * cover.scale, cover.offsetY + rect.y * cover.scale, rect.width * cover.scale, rect.height * cover.scale);
  return { element, init, start, pause, resume, destroy, mapBackgroundRectToViewport };
}
