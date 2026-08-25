export const SFX_NAMES = ['select', 'match', 'wrong', 'hint', 'shuffle', 'pause', 'resume', 'win', 'lose'] as const;
export type SfxName = typeof SFX_NAMES[number];

const SFX_FILES: Record<SfxName, string> = {
  select: 'select.wav', match: 'match.wav', wrong: 'wrong.wav', hint: 'hint.wav', shuffle: 'shuffle.wav',
  pause: 'pause.wav', resume: 'resume.wav', win: 'win.wav', lose: 'lose.wav',
};

export interface AudioLike {
  volume: number;
  currentTime: number;
  preload?: string;
  onended?: (() => void) | null;
  play: () => Promise<void> | void;
  pause: () => void;
  load?: () => void;
}

export interface AudioContextLike { state?: AudioContextState; resume: () => Promise<void> | void; }
export type AudioFactory = (src: string) => AudioLike | null;
export type AudioContextFactory = () => AudioContextLike | null;
export interface AudioLifecycleDebugState { contextState: AudioContextState | 'unavailable'; unlocked: boolean; fullscreen: boolean; autoplayAttempted: boolean; autoplaySucceeded: boolean; autoplayBlocked: boolean; }

export function createSfxPaths(baseUrl: string): Record<SfxName, string> {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return Object.fromEntries(SFX_NAMES.map((name) => [name, `${base}assets/audio/sfx/${SFX_FILES[name]}`])) as Record<SfxName, string>;
}

export const SFX_PATHS = createSfxPaths(import.meta.env.BASE_URL);

function defaultAudioFactory(src: string): AudioLike | null {
  if (typeof Audio === 'undefined') return null;
  return new Audio(src) as unknown as AudioLike;
}

function defaultAudioContextFactory(): AudioContextLike | null {
  const AudioContextConstructor = globalThis.AudioContext ?? (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  return new AudioContextConstructor();
}

export class AudioManager {
  private readonly cache = new Map<SfxName, AudioLike>();
  private readonly activeSingles = new Map<SfxName, AudioLike>();
  private readonly activeMatches = new Set<AudioLike>();
  private audioContext: AudioContextLike | null = null;
  private volume = .45;
  private muted = false;
  private userUnlocked = false;
  private autoplayAttempted = false;
  private autoplaySucceeded = false;
  private autoplayBlocked = false;
  readonly music: MusicPlayer;

  constructor(
    private readonly audioFactory: AudioFactory = defaultAudioFactory,
    private readonly audioContextFactory: AudioContextFactory = defaultAudioContextFactory,
    private readonly paths: Record<SfxName, string> = SFX_PATHS,
  ) { this.music = new MusicPlayer(() => this.getAudioContext()); }

  preload(): void { SFX_NAMES.forEach((name) => { this.getOrCreate(name); }); }

  prepare(): void { this.getAudioContext(); this.publishDebug(); }

  async unlock(): Promise<boolean> {
    try {
      if (this.audioContext?.state === 'closed') this.audioContext = null;
      this.audioContext ??= this.audioContextFactory();
      const result = this.audioContext?.resume();
      if (result) await Promise.resolve(result);
      this.userUnlocked = Boolean(this.audioContext);
      this.publishDebug();
      return this.userUnlocked;
    } catch { this.publishDebug(); return false; }
  }

  async attemptAutoplay(startMusic: () => Promise<boolean>, settleTimeoutMs = 250): Promise<boolean> {
    if (this.autoplayAttempted) return this.autoplaySucceeded;
    if (this.userUnlocked) return false;
    this.autoplayAttempted = true; this.publishDebug();
    try {
      const context = this.getAudioContext();
      if (!context) { this.autoplayBlocked = true; this.publishDebug(); return false; }
      const resumed = Promise.resolve(context.resume()).then(() => context.state === 'running');
      const running = await Promise.race([resumed, new Promise<false>((resolve) => globalThis.setTimeout(() => resolve(false), settleTimeoutMs))]);
      if (!running) { this.autoplayBlocked = true; this.publishDebug(); return false; }
      this.userUnlocked = true;
      const started = await startMusic();
      this.autoplaySucceeded = started; this.publishDebug(); return started;
    } catch { this.autoplayBlocked = true; this.publishDebug(); return false; }
  }

  getAudioContext(): AudioContext | null {
    try {
      if (this.audioContext?.state === 'closed') this.audioContext = null;
      this.audioContext ??= this.audioContextFactory();
    } catch { return null; }
    return this.audioContext && 'createBufferSource' in this.audioContext ? this.audioContext as AudioContext : null;
  }

  recover(): void {
    if (!this.userUnlocked) return;
    void this.unlock().then((unlocked) => { if (unlocked) this.music.ensurePlayback(); this.publishDebug(); });
  }

  get isUserUnlocked(): boolean { return this.userUnlocked; }
  publishDebug(): void {
    const state: AudioLifecycleDebugState = { contextState: this.audioContext?.state ?? 'unavailable', unlocked: this.userUnlocked, fullscreen: typeof document !== 'undefined' && Boolean(document.fullscreenElement), autoplayAttempted: this.autoplayAttempted, autoplaySucceeded: this.autoplaySucceeded, autoplayBlocked: this.autoplayBlocked };
    (globalThis as typeof globalThis & { __OPEN_LINK_AUDIO__?: AudioLifecycleDebugState }).__OPEN_LINK_AUDIO__ = state;
  }

  play(name: SfxName): void {
    if (!SFX_NAMES.includes(name)) return;
    if (name === 'match') { this.playMatch(); return; }
    if (this.activeSingles.has(name)) return;
    const audio = this.getOrCreate(name);
    if (!audio) return;
    this.activeSingles.set(name, audio);
    this.start(audio, () => this.activeSingles.delete(name));
  }

  setSfxVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    this.forEachAudio((audio) => { audio.volume = this.effectiveVolume(); });
  }

  mute(): void { this.muted = true; this.forEachAudio((audio) => { audio.volume = 0; }); }
  unmute(): void { this.muted = false; this.forEachAudio((audio) => { audio.volume = this.effectiveVolume(); }); }

  stopAll(): void {
    this.forEachAudio((audio) => { try { audio.pause(); audio.currentTime = 0; } catch { /* Ignore unavailable media. */ } });
    this.activeSingles.clear(); this.activeMatches.clear();
  }

  get cachedCount(): number { return this.cache.size; }

  private playMatch(): void {
    if (this.activeMatches.size >= 3) return;
    const audio = this.createAudio('match');
    if (!audio) return;
    this.activeMatches.add(audio);
    this.start(audio, () => this.activeMatches.delete(audio));
  }

  private getOrCreate(name: SfxName): AudioLike | null {
    const cached = this.cache.get(name);
    if (cached) return cached;
    const audio = this.createAudio(name);
    if (audio) this.cache.set(name, audio);
    return audio;
  }

  private createAudio(name: SfxName): AudioLike | null {
    try {
      const audio = this.audioFactory(this.paths[name]);
      if (!audio) return null;
      audio.preload = 'auto'; audio.volume = this.effectiveVolume(); audio.load?.();
      return audio;
    } catch { return null; }
  }

  private start(audio: AudioLike, cleanup: () => void): void {
    try {
      audio.currentTime = 0; audio.volume = this.effectiveVolume();
      audio.onended = cleanup;
      const result = audio.play();
      if (result) void Promise.resolve(result).catch(() => { cleanup(); });
    } catch { cleanup(); }
  }

  private effectiveVolume(): number { return this.muted ? 0 : this.volume; }
  private forEachAudio(callback: (audio: AudioLike) => void): void { [...this.cache.values(), ...this.activeMatches].forEach(callback); }
}
import { MusicPlayer } from './music-player';
