import { describe, expect, it } from 'vitest';
import { canRetryStartScreenVideo, canScheduleStartScreenVideoRetry, nextStartScreenVideoState } from '../src/ui/start-screen-video-state';

describe('start screen video state machine', () => {
  it('promotes successful startup playback and keeps the video eligible for normal operation', () => {
    const loading = nextStartScreenVideoState('initial', 'activate');
    expect(loading).toBe('loading');
    expect(nextStartScreenVideoState(loading, 'playing')).toBe('playing');
    expect(canRetryStartScreenVideo('playing')).toBe(false);
  });

  it('treats a rejected play request as temporary and allows a later recovery', () => {
    const fallback = nextStartScreenVideoState('loading', 'play-rejected');
    expect(fallback).toBe('temporary-fallback');
    expect(canRetryStartScreenVideo(fallback)).toBe(true);
    expect(nextStartScreenVideoState(fallback, 'recover')).toBe('loading');
    expect(nextStartScreenVideoState('loading', 'playing')).toBe('playing');
  });

  it('does not turn waiting or stalled startup into a permanent fallback', () => {
    expect(nextStartScreenVideoState('initial', 'waiting')).toBe('loading');
    expect(nextStartScreenVideoState('loading', 'stalled')).toBe('loading');
    expect(canRetryStartScreenVideo('loading')).toBe(true);
  });

  it('recovers a temporary fallback after a lifecycle return without duplicating terminal state', () => {
    expect(nextStartScreenVideoState('temporary-fallback', 'recover')).toBe('loading');
    expect(nextStartScreenVideoState('loading', 'playing')).toBe('playing');
  });

  it('keeps a genuine fatal media error in the permanent fallback state', () => {
    expect(nextStartScreenVideoState('loading', 'fatal-error')).toBe('permanent-fallback');
    expect(canRetryStartScreenVideo('permanent-fallback')).toBe(false);
  });

  it('does not schedule duplicate or unbounded recovery retries', () => {
    expect(canScheduleStartScreenVideoRetry('temporary-fallback', true, 0, 2)).toBe(false);
    expect(canScheduleStartScreenVideoRetry('temporary-fallback', false, 2, 2)).toBe(false);
    expect(canScheduleStartScreenVideoRetry('temporary-fallback', false, 1, 2)).toBe(true);
  });
});
