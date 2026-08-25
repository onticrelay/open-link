import type { SourceRect } from './types';

export const DUST_CALIBRATION = false;
export const DUST_RENDER_DEBUG = false;
// Production-tuned values retained from the approved ambient pass.
const config = { desktop: 36, tablet: 24, mobile: 16, primary: { x: 70, y: 80, width: 410, height: 390 } satisfies SourceRect, secondary: { x: 420, y: 180, width: 180, height: 250 } satisfies SourceRect, startupDelay: 800 };
export interface DustParticles { init(): void; start(): void; pause(): void; resume(): void; destroy(): void; updateLayout(): void; }
export function createDustParticles(layer: HTMLElement, map: (rect: SourceRect) => DOMRect): DustParticles {
  const root = document.createElement('div'); root.className = 'ol-ambient-dust'; let nodes: HTMLElement[] = []; let ready = false;
  const count = () => innerWidth < 760 || innerHeight < 500 ? config.mobile : innerWidth < 1200 ? config.tablet : config.desktop;
  const updateLayout = () => { const primary = map(config.primary); const secondary = map(config.secondary); root.style.inset = '0'; nodes.forEach((node, index) => { const area = index % 10 === 0 ? secondary : primary; const x = ((index * 37) % 100) / 100; const y = ((index * 61) % 100) / 100; node.style.left = `${area.x + area.width * x}px`; node.style.top = `${area.y + area.height * y}px`; }); };
  const init = () => { if (ready || matchMedia('(prefers-reduced-motion: reduce)').matches) return; ready = true; root.dataset.testid = 'ambient-dust'; layer.append(root); nodes = Array.from({ length: count() }, (_, index) => { const node = document.createElement('i'); const size = 4 + index % 6; node.className = 'ol-ambient-dust__particle'; node.style.setProperty('--dust-size', `${size}px`); node.style.setProperty('--dust-opacity', `${.35 + (index % 31) / 100}`); node.style.setProperty('--dust-duration', `${16 + index % 13}s`); node.style.setProperty('--dust-delay', `${-1 - index * 1.17}s`); node.style.setProperty('--dust-x', `${-20 + index * 11 % 56}px`); node.style.setProperty('--dust-y', `${-35 - index * 17 % 76}px`); root.append(node); return node; }); updateLayout(); };
  return { init, start: () => { init(); root.dataset.state = 'running'; }, pause: () => { root.dataset.state = 'paused'; }, resume: () => { if (ready) root.dataset.state = 'running'; }, destroy: () => { nodes = []; root.remove(); ready = false; }, updateLayout };
}
