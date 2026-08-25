export interface StartScreenPortraitAmbientController {
  activate(): void;
  deactivate(): void;
  destroy(): void;
}

/**
 * Keeps the CSS-driven portrait scene in the same lifecycle as the approved
 * landscape movie. The layers themselves are full source canvases so they
 * remain registered while the presentation crops them with `cover`.
 */
export function createStartScreenPortraitAmbientController(root: HTMLElement): StartScreenPortraitAmbientController {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;

  const update = () => {
    root.dataset.state = active && !document.hidden && !reducedMotion.matches ? 'running' : 'paused';
  };

  const onPreferenceChange = () => update();
  reducedMotion.addEventListener('change', onPreferenceChange);
  document.addEventListener('visibilitychange', update);

  return {
    activate() { active = true; update(); },
    deactivate() { active = false; update(); },
    destroy() {
      active = false;
      reducedMotion.removeEventListener('change', onPreferenceChange);
      document.removeEventListener('visibilitychange', update);
    },
  };
}
