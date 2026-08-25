export interface StartScreenVideoController {
  activate(): void;
  deactivate(): void;
  destroy(): void;
}

export function createStartScreenVideoController(video: HTMLVideoElement, shouldPlay: () => boolean = () => true): StartScreenVideoController {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let failed = false;

  const showFallback = () => {
    failed = true;
    video.pause();
    video.hidden = true;
  };

  const playWhenAllowed = () => {
    if (!active || failed || reducedMotion.matches || document.hidden || !shouldPlay()) {
      video.pause();
      video.hidden = reducedMotion.matches || failed;
      return;
    }
    video.hidden = false;
    void video.play().catch(showFallback);
  };

  const onMotionPreferenceChange = () => playWhenAllowed();
  const onVisibilityChange = () => playWhenAllowed();
  const onVideoError = () => showFallback();

  reducedMotion.addEventListener('change', onMotionPreferenceChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', playWhenAllowed, {passive: true});
  window.addEventListener('orientationchange', playWhenAllowed);
  video.addEventListener('error', onVideoError);

  if (reducedMotion.matches) video.hidden = true;

  return {
    activate() {
      active = true;
      playWhenAllowed();
    },
    deactivate() {
      active = false;
      video.pause();
    },
    destroy() {
      active = false;
      video.pause();
      reducedMotion.removeEventListener('change', onMotionPreferenceChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', playWhenAllowed);
      window.removeEventListener('orientationchange', playWhenAllowed);
      video.removeEventListener('error', onVideoError);
    },
  };
}
