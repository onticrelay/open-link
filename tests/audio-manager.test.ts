import { describe, expect, it } from 'vitest';
import { AudioManager, createSfxPaths, SFX_NAMES, type AudioLike } from '../src/audio/audio-manager';

function fakeAudio(play: () => Promise<void> | void = () => undefined): AudioLike {
  return { volume: 0, currentTime: 0, play, pause: () => undefined, load: () => undefined, onended: null };
}

describe('AudioManager', () => {
  it('records allowed and rejected best-effort autoplay without duplicate attempts', async () => {
    let starts = 0;
    const allowedContext = { state: 'running' as AudioContextState, resume: () => Promise.resolve(), createBufferSource: () => undefined };
    const allowed = new AudioManager(() => fakeAudio(), () => allowedContext, createSfxPaths('/'));
    expect(await allowed.attemptAutoplay(async () => { starts += 1; return true; })).toBe(true);
    expect(await allowed.attemptAutoplay(async () => { starts += 1; return true; })).toBe(true); expect(starts).toBe(1);
    const rejected = new AudioManager(() => fakeAudio(), () => ({ state: 'suspended' as AudioContextState, resume: () => Promise.reject(new DOMException('blocked', 'NotAllowedError')), createBufferSource: () => undefined } as never), createSfxPaths('/'));
    expect(await rejected.attemptAutoplay(async () => true)).toBe(false);
  });
  it('prepares without unlocking and ignores recovery until a genuine unlock', async () => {
    let resumes = 0; const context = { state: 'suspended' as AudioContextState, resume: () => { resumes += 1; } };
    const manager = new AudioManager(() => fakeAudio(), () => context, createSfxPaths('/'));
    manager.prepare(); expect(resumes).toBe(0); expect(manager.isUserUnlocked).toBe(false);
    manager.recover(); expect(resumes).toBe(0);
    expect(await manager.unlock()).toBe(true); expect(resumes).toBe(1); expect(manager.isUserUnlocked).toBe(true);
    manager.recover(); await Promise.resolve(); expect(resumes).toBe(2);
  });
  it('uses deployment-safe paths and preloads every SFX', () => {
    const paths = createSfxPaths('/games/open-link/'); const created: string[] = [];
    const manager = new AudioManager((src) => { created.push(src); return fakeAudio(); }, () => null, paths);
    manager.preload();
    expect(manager.cachedCount).toBe(SFX_NAMES.length);
    expect(created).toEqual(SFX_NAMES.map((name) => paths[name]));
    expect(paths.match).toBe('/games/open-link/assets/audio/sfx/match.wav');
  });

  it('ignores unknown sounds and playback failures without throwing', () => {
    const manager = new AudioManager(() => fakeAudio(() => Promise.reject(new Error('blocked'))), () => null, createSfxPaths('/games/open-link/'));
    expect(() => manager.play('missing' as never)).not.toThrow();
    expect(() => manager.play('select')).not.toThrow();
  });

  it('survives unavailable audio construction and unlock failures', () => {
    const manager = new AudioManager(() => { throw new Error('unavailable'); }, () => { throw new Error('blocked'); }, createSfxPaths('/games/open-link/'));
    expect(() => { manager.preload(); manager.unlock(); manager.play('match'); manager.stopAll(); }).not.toThrow();
    expect(manager.cachedCount).toBe(0);
  });

  it('applies volume, mute, and limits overlapping match instances', () => {
    const created: AudioLike[] = []; const manager = new AudioManager(() => { const audio = fakeAudio(); created.push(audio); return audio; }, () => null, createSfxPaths('/games/open-link/'));
    manager.setSfxVolume(.7); manager.preload(); manager.mute(); expect(created.every((audio) => audio.volume === 0)).toBe(true);
    manager.unmute(); expect(created.every((audio) => audio.volume === .7)).toBe(true);
    // Music attenuation is isolated in MusicPlayer; SFX retains its requested gain.
    expect(created.every((audio) => audio.volume === .7)).toBe(true);
    manager.play('match'); manager.play('match'); manager.play('match'); manager.play('match');
    expect(created).toHaveLength(SFX_NAMES.length + 3);
  });
});
