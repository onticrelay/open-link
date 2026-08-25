import { describe, expect, it } from 'vitest';
import { clampMusicVolume, DEFAULT_MUSIC_VOLUME, effectiveMusicGain, GameplayShuffleBag, MUSIC_GAIN_SCALE, MUSIC_TRACK_IDS } from '../src/audio/music-player';

describe('production music playlist', () => {
  it('contains only the approved menu and gameplay tracks', () => {
    expect(MUSIC_TRACK_IDS).toEqual(['open', '1', '2', '3']);
    expect(MUSIC_TRACK_IDS).not.toContain('4');
  });

  it('clamps music volume without changing the existing default', () => {
    expect(clampMusicVolume(-1)).toBe(0);
    expect(clampMusicVolume(.24)).toBe(.24);
    expect(clampMusicVolume(2)).toBe(1);
    expect(clampMusicVolume(Number.NaN)).toBe(DEFAULT_MUSIC_VOLUME);
    expect(MUSIC_GAIN_SCALE).toBe(.7);
    expect(effectiveMusicGain(.7)).toBeCloseTo(.49);
  });

  it('uses an exact 40/20/40 weighted shuffle bag without adjacent repeats', () => {
    const bag = new GameplayShuffleBag(() => .999999);
    const played = Array.from({ length: 500 }, () => bag.next());
    expect(played.filter((id) => id === '1')).toHaveLength(200);
    expect(played.filter((id) => id === '2')).toHaveLength(100);
    expect(played.filter((id) => id === '3')).toHaveLength(200);
    for (let index = 1; index < played.length; index += 1) expect(played[index]).not.toBe(played[index - 1]);
  });

  it('remains repetition-safe across adversarial bag boundaries', () => {
    for (const sample of [0, .25, .5, .75, .999999]) {
      const bag = new GameplayShuffleBag(() => sample);
      const played = Array.from({ length: 100 }, () => bag.next());
      for (let index = 1; index < played.length; index += 1) expect(played[index]).not.toBe(played[index - 1]);
    }
  });
});
