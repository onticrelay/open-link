import type { SourceRect } from './types';

const regions = [{ x: 610, y: 640, width: 720, height: 150 }, { x: 620, y: 790, width: 700, height: 105 }] satisfies SourceRect[];
export interface GlassReflection { init(): void; start(): void; pause(): void; resume(): void; destroy(): void; updateLayout(): void; }
export function createGlassReflection(layer: HTMLElement, map: (rect: SourceRect) => DOMRect): GlassReflection {
  const root = document.createElement('div'); root.className = 'ol-ambient-reflection'; let ready = false;
  const updateLayout = () => [...root.children].forEach((node, index) => { const rect = map(regions[index]!); const element = node as HTMLElement; element.style.left = `${rect.x}px`; element.style.top = `${rect.y}px`; element.style.width = `${rect.width}px`; element.style.height = `${rect.height}px`; });
  const init = () => { if (ready || matchMedia('(prefers-reduced-motion: reduce)').matches) return; ready = true; layer.append(root); regions.forEach((_, index) => { const pane = document.createElement('div'); pane.className = 'ol-ambient-reflection__pane'; pane.innerHTML = '<i></i>'; root.append(pane); }); updateLayout(); };
  return { init, start: () => { init(); root.dataset.state = 'running'; }, pause: () => { root.dataset.state = 'paused'; }, resume: () => { if (ready) root.dataset.state = 'running'; }, destroy: () => { root.remove(); ready = false; }, updateLayout };
}
