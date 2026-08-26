import { DEV_TOOLS } from '../config/developer';
import { canScheduleStartScreenVideoRetry, nextStartScreenVideoState, type StartScreenVideoState } from './start-screen-video-state';

export interface StartScreenVideoController {
  activate(): void;
  deactivate(): void;
  destroy(): void;
}

export function createStartScreenVideoController(video: HTMLVideoElement, shouldPlay: () => boolean = () => true): StartScreenVideoController {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const maxRecoveryAttempts = 2;
  const retryDelays = [250, 750];
  let active = false;
  let state: StartScreenVideoState = 'initial';
  let recoveryAttempts = 0;
  let retryTimer: number | undefined;
  let playRequestPending = false;

  const selectedSource = () => video.currentSrc || video.src;
  const trace = (event: string, detail: Record<string, unknown> = {}) => {
    if (!DEV_TOOLS) return;
    console.info('[OpenLink StartVideo]', JSON.stringify({
      event,
      source: selectedSource(),
      currentTime: video.currentTime,
      readyState: video.readyState,
      networkState: video.networkState,
      paused: video.paused,
      hidden: video.hidden,
      visibilityState: document.visibilityState,
      state,
      ...detail,
    }));
  };

  const clearRetry = () => {
    if (retryTimer === undefined) return;
    window.clearTimeout(retryTimer);
    retryTimer = undefined;
  };

  const setState = (event: Parameters<typeof nextStartScreenVideoState>[1]) => {
    state = nextStartScreenVideoState(state, event);
  };

  const isFatalMediaError = () => {
    const code = video.error?.code;
    return code === MediaError.MEDIA_ERR_DECODE || code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED;
  };

  const canAttemptPlayback = () => active && !reducedMotion.matches && !document.hidden && shouldPlay() && state !== 'permanent-fallback';

  const revealPlayingVideo = () => {
    clearRetry();
    recoveryAttempts = 0;
    setState('playing');
    video.hidden = false;
    trace('VIDEO_PLAYING');
  };

  const enterFallback = (reason: string, permanent = false) => {
    clearRetry();
    video.pause();
    video.hidden = true;
    setState(permanent ? 'fatal-error' : 'play-rejected');
    trace('VIDEO_FALLBACK_ENTER', { reason, permanent, errorCode: video.error?.code, errorMessage: video.error?.message });
    if (!permanent) scheduleRecovery(reason);
  };

  const scheduleRecovery = (reason: string) => {
    if (!canScheduleStartScreenVideoRetry(state, retryTimer !== undefined, recoveryAttempts, maxRecoveryAttempts) || !canAttemptPlayback()) return;
    const delay = retryDelays[recoveryAttempts++]!;
    trace('VIDEO_RECOVERY_ATTEMPT', { reason, delay, attempt: recoveryAttempts });
    retryTimer = window.setTimeout(() => {
      retryTimer = undefined;
      requestPlayback('retry');
    }, delay);
  };

  const requestPlayback = (reason: string) => {
    if (!canAttemptPlayback() || playRequestPending) return;
    if (!video.paused && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      revealPlayingVideo();
      return;
    }
    clearRetry();
    setState(state === 'temporary-fallback' ? 'recover' : 'play-request');
    // Keep the static fallback in place until a usable frame is actually playing.
    video.hidden = true;
    playRequestPending = true;
    trace('VIDEO_PLAY_REQUEST', { reason });
    void video.play().then(() => {
      playRequestPending = false;
      trace('VIDEO_PLAY_RESOLVED', { reason });
      if (!video.paused && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) revealPlayingVideo();
    }).catch((error: unknown) => {
      playRequestPending = false;
      trace('VIDEO_PLAY_REJECTED', { reason, rejection: error instanceof Error ? error.message : String(error) });
      enterFallback('play-rejected');
    });
  };

  const playWhenAllowed = (reason = 'state-change') => {
    if (!active || reducedMotion.matches || document.hidden || !shouldPlay()) {
      clearRetry();
      video.pause();
      video.hidden = reducedMotion.matches || state === 'permanent-fallback';
      return;
    }
    requestPlayback(reason);
  };

  const onMotionPreferenceChange = () => playWhenAllowed('motion-preference');
  const onVisibilityChange = () => { trace('VISIBILITY_CHANGE'); playWhenAllowed('visibility-change'); };
  const onPageShow = () => { trace('ANDROID_RESUME'); playWhenAllowed('pageshow'); };
  const onFocus = () => { trace('ANDROID_RESUME'); playWhenAllowed('focus'); };
  const onResize = () => playWhenAllowed('resize');
  const onOrientationChange = () => playWhenAllowed('orientation-change');
  const onVideoError = () => enterFallback('media-error', isFatalMediaError());
  const onPlaying = () => revealPlayingVideo();
  const onCanPlay = () => { trace('VIDEO_CANPLAY'); if (state === 'temporary-fallback') requestPlayback('canplay'); };
  const onLoadStart = () => trace('VIDEO_LOADSTART');
  const onLoadedMetadata = () => trace('VIDEO_LOADEDMETADATA');
  const onLoadedData = () => trace('VIDEO_LOADEDDATA');
  const onWaiting = () => { trace('VIDEO_WAITING'); if (state === 'loading') scheduleRecovery('waiting'); };
  const onStalled = () => { trace('VIDEO_STALLED'); if (state === 'loading') scheduleRecovery('stalled'); };
  const onSuspend = () => trace('VIDEO_SUSPEND');
  const onAbort = () => trace('VIDEO_ABORT');
  const onPause = () => trace('VIDEO_PAUSE');

  reducedMotion.addEventListener('change', onMotionPreferenceChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('focus', onFocus);
  window.addEventListener('resize', onResize, {passive: true});
  window.addEventListener('orientationchange', onOrientationChange);
  video.addEventListener('error', onVideoError);
  video.addEventListener('playing', onPlaying);
  video.addEventListener('canplay', onCanPlay);
  video.addEventListener('loadstart', onLoadStart);
  video.addEventListener('loadedmetadata', onLoadedMetadata);
  video.addEventListener('loadeddata', onLoadedData);
  video.addEventListener('waiting', onWaiting);
  video.addEventListener('stalled', onStalled);
  video.addEventListener('suspend', onSuspend);
  video.addEventListener('abort', onAbort);
  video.addEventListener('pause', onPause);

  if (reducedMotion.matches) video.hidden = true;

  return {
    activate() {
      active = true;
      setState('activate');
      trace('VIDEO_SELECT');
      playWhenAllowed('activate');
    },
    deactivate() {
      active = false;
      clearRetry();
      setState('deactivate');
      video.pause();
    },
    destroy() {
      active = false;
      clearRetry();
      video.pause();
      reducedMotion.removeEventListener('change', onMotionPreferenceChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      video.removeEventListener('error', onVideoError);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('loadstart', onLoadStart);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('stalled', onStalled);
      video.removeEventListener('suspend', onSuspend);
      video.removeEventListener('abort', onAbort);
      video.removeEventListener('pause', onPause);
    },
  };
}
