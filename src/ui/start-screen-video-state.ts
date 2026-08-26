export type StartScreenVideoState = 'initial' | 'loading' | 'playing' | 'temporary-fallback' | 'permanent-fallback' | 'inactive';

export type StartScreenVideoEvent =
  | 'activate'
  | 'play-request'
  | 'play-rejected'
  | 'playing'
  | 'waiting'
  | 'stalled'
  | 'recover'
  | 'fatal-error'
  | 'deactivate';

/**
 * A deliberately small, DOM-free description of the video controller's state.
 * Keeping this transition table pure makes transient fallback behaviour testable.
 */
export function nextStartScreenVideoState(state: StartScreenVideoState, event: StartScreenVideoEvent): StartScreenVideoState {
  if (event === 'deactivate') return 'inactive';
  if (event === 'fatal-error') return 'permanent-fallback';
  if (event === 'playing') return 'playing';
  if (event === 'activate' || event === 'recover' || event === 'play-request') return 'loading';
  if (event === 'play-rejected') return 'temporary-fallback';
  if ((event === 'waiting' || event === 'stalled') && state === 'initial') return 'loading';
  return state;
}

export function canRetryStartScreenVideo(state: StartScreenVideoState): boolean {
  return state !== 'playing' && state !== 'permanent-fallback' && state !== 'inactive';
}

export function canScheduleStartScreenVideoRetry(state: StartScreenVideoState, retryPending: boolean, attempts: number, maxAttempts: number): boolean {
  return canRetryStartScreenVideo(state) && !retryPending && attempts < maxAttempts;
}
