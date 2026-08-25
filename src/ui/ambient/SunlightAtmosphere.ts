import type { SourceRect } from './types';

// This source-space box is calibrated against bg.png (1672 × 941), not the viewport.
// Its centre line starts in the left main window at (156, 118), travels 20° down-right,
// and fades before reaching the display cabinet's front at about (670, 315).
export const VOLUMETRIC_SUNLIGHT_SOURCE = { x: 130, y: 100, width: 540, height: 260 } as const satisfies SourceRect;

export interface SunlightAtmosphere {
  init(): void;
  start(): void;
  pause(): void;
  resume(): void;
  destroy(): void;
  updateLayout(): void;
}

export function createSunlightAtmosphere(layer: HTMLElement, map: (rect: SourceRect) => DOMRect): SunlightAtmosphere {
  const root = document.createElement('div');
  root.className = 'ol-sunlight-atmosphere';
  root.dataset.testid = 'volumetric-sunlight';
  root.setAttribute('aria-hidden', 'true');
  let ready = false;

  const updateLayout = () => {
    if (!ready) return;
    const rect = map(VOLUMETRIC_SUNLIGHT_SOURCE);
    root.style.left = `${rect.x}px`;
    root.style.top = `${rect.y}px`;
    root.style.width = `${rect.width}px`;
    root.style.height = `${rect.height}px`;
  };

  const init = () => {
    if (ready) return;
    ready = true;
    root.innerHTML = '<i class="ol-sunlight-atmosphere__beam ol-sunlight-atmosphere__beam--feather" data-testid="volumetric-sunlight-feather"></i><i class="ol-sunlight-atmosphere__beam ol-sunlight-atmosphere__beam--main" data-testid="volumetric-sunlight-main"></i><i class="ol-sunlight-atmosphere__beam ol-sunlight-atmosphere__beam--core" data-testid="volumetric-sunlight-core"></i>';
    layer.append(root);
    updateLayout();
  };

  return {
    init,
    start: () => { init(); root.dataset.state = 'running'; },
    pause: () => { if (ready) root.dataset.state = 'paused'; },
    resume: () => { if (ready) root.dataset.state = 'running'; },
    destroy: () => { root.remove(); ready = false; },
    updateLayout,
  };
}
