export const MUSIC_TRACK_IDS = ['open', '1', '2', '3'] as const;
export type MusicTrackId = typeof MUSIC_TRACK_IDS[number];
export type MusicMode = 'menu' | 'gameplay';
export type DesiredMusicState = MusicMode | 'silent' | 'result';
export type MusicState = 'idle' | 'loading' | 'playing' | 'fading' | 'paused' | 'stopped' | 'unavailable';

export const DEFAULT_MUSIC_VOLUME = .24;
export const MUSIC_FADE_SECONDS = .4;
export const MUSIC_GAIN_SCALE = .7;
export const RESULT_RESUME_FADE_SECONDS = .5;
const START_DELAY_SECONDS = .02;
const MENU_EXIT_FADE_SECONDS = 1.5;
const GAMEPLAY_ENTRY_FADE_SECONDS = .75;

export function clampMusicVolume(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_MUSIC_VOLUME;
}

export function effectiveMusicGain(value: number): number { return clampMusicVolume(value) * MUSIC_GAIN_SCALE; }

/** Weighted shuffle bag: 1=40%, 2=20%, 3=40%, with no adjacent repeats. */
export class GameplayShuffleBag {
  private bag: MusicTrackId[] = [];
  private previous: MusicTrackId | null = null;

  constructor(private readonly random: () => number = Math.random) {}

  next(): MusicTrackId {
    if (!this.bag.length) this.refill();
    const next = this.bag.shift()!;
    this.previous = next;
    return next;
  }

  private refill(): void {
    const valid: MusicTrackId[][] = [];
    const build = (remaining: MusicTrackId[], result: MusicTrackId[]): void => {
      if (!remaining.length) { valid.push(result); return; }
      for (const id of new Set(remaining)) {
        if (id === result.at(-1) || (!result.length && id === this.previous)) continue;
        const index = remaining.indexOf(id); const next = remaining.slice(); next.splice(index, 1);
        build(next, [...result, id]);
      }
    };
    build(['1', '1', '2', '3', '3'], []);
    const sample = Math.max(0, Math.min(.999999, this.random()));
    this.bag = valid[Math.floor(sample * valid.length)] ?? ['1', '3', '1', '2', '3'];
  }
}

interface ActiveSource {
  node: AudioBufferSourceNode;
  trackId: MusicTrackId;
  startedAt: number;
  offset: number;
  generation: number;
}

export interface MusicDebugState {
  state: MusicState;
  mode: MusicMode | null;
  trackId: MusicTrackId | null;
  generation: number;
  activeChannels: number;
  loadedTracks: MusicTrackId[];
  loadErrors: string[];
  contextState: AudioContextState | 'unavailable';
  position: number;
  masterGain: number;
  normalGain: number;
  pendingGameplayTransition: boolean;
  desiredMusicState: DesiredMusicState;
}

/** A single Web Audio music channel. It never owns more than one source node. */
export class MusicPlayer {
  private state: MusicState = 'idle';
  private mode: MusicMode | null = null;
  private desiredMusicState: DesiredMusicState = 'silent';
  private selectedTrack: MusicTrackId | null = null;
  private buffers = new Map<MusicTrackId, AudioBuffer>();
  private active: ActiveSource | null = null;
  private master: GainNode | null = null;
  private generation = 0;
  private intentGeneration = 0;
  private position = 0;
  private volume = DEFAULT_MUSIC_VOLUME;
  private muted = false;
  private preloadPromise: Promise<void> | null = null;
  private menuPreloadPromise: Promise<void> | null = null;
  private transitionTimer: number | null = null;
  private pendingGameplayTransition = false;
  private menuExitFadeStarted = false;
  private loadErrors: string[] = [];
  private readonly bag: GameplayShuffleBag;

  constructor(
    private readonly getContext: () => AudioContext | null,
    private readonly baseUrl = import.meta.env.BASE_URL,
    private readonly fetcher: typeof fetch = (input, init) => fetch(input, init),
    random: () => number = Math.random,
  ) { this.bag = new GameplayShuffleBag(random); }

  preloadMusic(): Promise<void> {
    if (this.preloadPromise) return this.preloadPromise;
    this.state = 'loading';
    this.preloadPromise = this.load().finally(() => {
      if (this.state === 'loading') this.state = this.buffers.size === MUSIC_TRACK_IDS.length ? 'idle' : 'unavailable';
      this.publish();
    });
    return this.preloadPromise;
  }

  async playMenu(): Promise<void> {
    const intent = ++this.intentGeneration;
    this.desiredMusicState = 'menu';
    await this.preloadMenu();
    if (intent !== this.intentGeneration || this.desiredMusicState !== 'menu') return;
    if (this.mode === 'menu' && this.pendingGameplayTransition) { this.cancelPendingGameplayTransition(); return; }
    await this.playMode('menu', intent);
  }
  async preloadMenuMusic(): Promise<void> { await this.preloadMenu(); }
  async playGameplay(): Promise<void> {
    if (this.state === 'fading') this.stopMusic();
    const intent = ++this.intentGeneration;
    this.desiredMusicState = 'gameplay';
    await this.preloadMusic();
    if (intent !== this.intentGeneration || this.desiredMusicState !== 'gameplay') return;
    if (this.mode === 'menu' && this.state === 'playing' && this.active) { this.beginPendingGameplayTransition(); return; }
    await this.playMode('gameplay', intent);
  }

  pauseMusic(): void {
    if (this.desiredMusicState === 'result') return;
    if (this.state !== 'playing' || !this.mode) return;
    if (!this.active) { this.clearTransition(); this.state = 'paused'; this.publish(); return; }
    const context = this.getContext();
    const buffer = this.buffers.get(this.active.trackId);
    if (context && buffer) this.position = (this.active.offset + Math.max(0, context.currentTime - this.active.startedAt)) % buffer.duration;
    this.stopSource(true);
    this.state = 'paused';
    this.publish();
  }

  /** Gives Result authoritative ownership by fading and releasing the entire BGM channel. */
  stopForResult(fadeSeconds = MUSIC_FADE_SECONDS): void {
    this.intentGeneration += 1;
    this.desiredMusicState = 'result';
    this.clearTransition();
    this.pendingGameplayTransition = false;
    this.menuExitFadeStarted = false;
    const generation = ++this.generation;
    const source = this.active;
    if (!source || !this.master) {
      this.stopSource(false); this.state = 'stopped'; this.mode = null; this.selectedTrack = null; this.position = 0; this.publish(); return;
    }
    this.state = 'fading'; source.node.onended = null; const now = this.master.context.currentTime;
    this.master.gain.cancelScheduledValues(now); this.master.gain.setValueAtTime(this.master.gain.value, now); this.master.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    this.transitionTimer = window.setTimeout(() => {
      this.transitionTimer = null;
      if (this.desiredMusicState !== 'result' || this.state !== 'fading' || this.active !== source || this.generation !== generation) return;
      this.stopSource(false); this.state = 'stopped'; this.mode = null; this.selectedTrack = null; this.position = 0; this.publish();
    }, fadeSeconds * 1000);
    this.publish();
  }

  resumeMusic(): void {
    if (this.desiredMusicState === 'result') return;
    if (!['paused', 'fading'].includes(this.state) || !this.mode) return;
    if (this.state === 'fading' && this.active) {
      this.clearTransition(); this.state = 'playing'; this.rampMaster(RESULT_RESUME_FADE_SECONDS); this.publish(); return;
    }
    const track = this.mode === 'menu' ? 'open' : this.selectedTrack;
    if (!track) return;
    this.state = 'playing';
    this.startSource(track, this.position, true, RESULT_RESUME_FADE_SECONDS);
  }

  ensurePlayback(): void {
    if (this.desiredMusicState === 'result') return;
    const context = this.getContext();
    if (!context || !this.mode) return;
    if (context.state === 'suspended') {
      void context.resume().then(() => this.ensurePlayback()).catch(() => undefined);
      return;
    }
    if (context.state !== 'running' || this.state !== 'playing') return;
    if (this.active && this.active.node.context !== context) {
      this.capturePosition(this.active); this.stopSource(true);
    }
    if (this.active) { if (this.pendingGameplayTransition) this.schedulePendingGameplayFade(); this.publish(); return; }
    const track = this.mode === 'menu' ? 'open' : this.selectedTrack ?? this.bag.next();
    this.startSource(track, this.position, true);
  }

  stopMusic(fadeSeconds = 0): void {
    this.intentGeneration += 1;
    this.desiredMusicState = 'silent';
    this.generation += 1;
    this.clearTransition();
    if (fadeSeconds > 0 && this.master && this.active) {
      const now = this.master.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0, now + fadeSeconds);
      const source = this.active;
      this.active = null;
      source.node.onended = null;
      window.setTimeout(() => { try { source.node.stop(); source.node.disconnect(); } catch { /* already ended */ } }, fadeSeconds * 1000 + 30);
    } else this.stopSource(false);
    this.state = 'stopped'; this.mode = null; this.selectedTrack = null; this.position = 0; this.pendingGameplayTransition = false; this.menuExitFadeStarted = false;
    this.publish();
  }

  setMusicVolume(value: number): void { this.volume = clampMusicVolume(value); this.rampMaster(.05); }
  muteMusic(): void { this.muted = true; this.rampMaster(.05); }
  unmuteMusic(): void { this.muted = false; this.rampMaster(.05); }
  getMusicState(): MusicState { return this.state; }
  getDebugState(): MusicDebugState {
    const context = this.getContext();
    return { state: this.state, mode: this.mode, trackId: this.currentTrackId(), generation: this.generation, activeChannels: this.active ? 1 : 0, loadedTracks: [...this.buffers.keys()], loadErrors: [...this.loadErrors], contextState: context?.state ?? 'unavailable', position: this.currentPosition(), masterGain: this.master?.gain.value ?? 0, normalGain: effectiveMusicGain(this.volume), pendingGameplayTransition: this.pendingGameplayTransition, desiredMusicState: this.desiredMusicState };
  }

  private async playMode(mode: MusicMode, intent: number): Promise<void> {
    if (mode === 'menu') await this.preloadMenu(); else await this.preloadMusic();
    if (intent !== this.intentGeneration || this.desiredMusicState !== mode) return;
    const ready = mode === 'menu' ? this.buffers.has('open') : MUSIC_TRACK_IDS.every((id) => this.buffers.has(id));
    if (!ready) { this.state = 'unavailable'; this.publish(); return; }
    if (this.mode === mode && ['playing', 'fading', 'paused'].includes(this.state)) { if (this.state === 'playing') this.ensurePlayback(); else this.resumeMusic(); return; }
    const generation = ++this.generation;
    const hadSource = Boolean(this.active);
    if (hadSource) this.fadeOutAndDetach(MUSIC_FADE_SECONDS);
    this.mode = mode; this.position = 0; this.state = 'playing';
    const track = mode === 'menu' ? 'open' : this.bag.next();
    this.selectedTrack = track;
    const begin = () => {
      if (generation === this.generation && this.state === 'playing' && this.mode === mode && this.desiredMusicState === mode) {
        this.startSource(track, 0, true);
      }
    };
    if (hadSource) this.transitionTimer = window.setTimeout(begin, MUSIC_FADE_SECONDS * 1000 + 20);
    else begin();
    this.publish();
  }

  private async load(): Promise<void> {
    this.menuPreloadPromise ??= this.loadMenuTrack();
    await this.menuPreloadPromise;
    this.publish();
    await Promise.all((['1', '2', '3'] as const).map((id) => this.loadTrack(id)));
  }

  private async preloadMenu(): Promise<void> {
    if (!this.menuPreloadPromise) this.menuPreloadPromise = this.loadMenuTrack();
    while (!this.menuPreloadPromise) await Promise.resolve();
    await this.menuPreloadPromise;
    this.publish();
  }

  private async loadMenuTrack(): Promise<void> { await this.loadTrack('open'); }

  private async loadTrack(id: MusicTrackId): Promise<void> {
    if (this.buffers.has(id)) return;
    const context = this.getContext();
    if (!context) return;
    try {
      const response = await this.fetcher(this.url(`${id}.ogg`));
      if (!response.ok) { this.loadErrors.push(`${id}:http-${response.status}`); return; }
      this.buffers.set(id, await context.decodeAudioData(await response.arrayBuffer()));
    } catch (error) { this.loadErrors.push(`${id}:${error instanceof Error ? error.message : String(error)}`); }
  }

  private startSource(trackId: MusicTrackId, offset: number, fadeIn: boolean, fadeSeconds = MUSIC_FADE_SECONDS): void {
    const context = this.getContext(); const buffer = this.buffers.get(trackId);
    if (!context || context.state === 'closed' || !buffer || this.state !== 'playing' || this.desiredMusicState === 'result') return;
    this.stopSource(false); this.ensureMaster(context);
    const generation = this.generation; const node = context.createBufferSource();
    node.buffer = buffer; node.loop = this.mode === 'menu' && !this.pendingGameplayTransition; node.connect(this.master!);
    const normalizedOffset = Math.max(0, offset % buffer.duration); const startedAt = context.currentTime + START_DELAY_SECONDS;
    this.active = { node, trackId, startedAt, offset: normalizedOffset, generation };
    this.selectedTrack = trackId;
    if (fadeIn) this.rampMaster(fadeSeconds, true);
    node.onended = () => {
      if (this.active?.node !== node || generation !== this.generation) return;
      this.active = null; this.position = 0;
      if (this.state !== 'playing' || this.desiredMusicState === 'result' || this.desiredMusicState === 'silent') return;
      if (this.pendingGameplayTransition) {
        this.clearTransition(); this.pendingGameplayTransition = false; this.menuExitFadeStarted = false; this.mode = 'gameplay';
        const gameplayTrack = this.bag.next(); this.selectedTrack = gameplayTrack;
        this.startSource(gameplayTrack, 0, true, GAMEPLAY_ENTRY_FADE_SECONDS); return;
      }
      if (this.desiredMusicState !== this.mode) return;
      const next = this.mode === 'menu' ? 'open' : this.bag.next();
      this.selectedTrack = next;
      this.startSource(next, 0, true);
    };
    node.start(startedAt, normalizedOffset);
    if (this.pendingGameplayTransition) this.schedulePendingGameplayFade();
    this.publish();
  }

  private beginPendingGameplayTransition(): void {
    if (this.pendingGameplayTransition || !this.active || this.active.trackId !== 'open') return;
    this.pendingGameplayTransition = true; this.menuExitFadeStarted = false; this.active.node.loop = false;
    this.schedulePendingGameplayFade(); this.publish();
  }

  private schedulePendingGameplayFade(): void {
    if (!this.pendingGameplayTransition || this.menuExitFadeStarted || !this.active || !this.master) return;
    this.clearTransition();
    const context = this.master.context;
    if (context.state !== 'running') return;
    const buffer = this.buffers.get('open'); if (!buffer) return;
    const remaining = Math.max(0, buffer.duration - this.currentPosition());
    const delay = Math.max(0, remaining - MENU_EXIT_FADE_SECONDS);
    this.transitionTimer = window.setTimeout(() => {
      this.transitionTimer = null;
      if (this.desiredMusicState !== 'gameplay' || !this.pendingGameplayTransition || !this.active || !this.master) return;
      if (this.master.context.state !== 'running') { this.schedulePendingGameplayFade(); return; }
      const secondsLeft = Math.max(.01, buffer.duration - this.currentPosition());
      if (secondsLeft > MENU_EXIT_FADE_SECONDS + .05) { this.schedulePendingGameplayFade(); return; }
      this.menuExitFadeStarted = true;
      const now = this.master.context.currentTime;
      this.master.gain.cancelScheduledValues(now); this.master.gain.setValueAtTime(this.master.gain.value, now); this.master.gain.linearRampToValueAtTime(0, now + Math.min(MENU_EXIT_FADE_SECONDS, secondsLeft));
      this.publish();
    }, delay * 1000);
  }

  private cancelPendingGameplayTransition(): void {
    this.clearTransition(); this.pendingGameplayTransition = false; this.menuExitFadeStarted = false;
    if (this.active) this.active.node.loop = true;
    if (this.state === 'playing') this.rampMaster(.2);
    else if (this.state === 'paused') this.resumeMusic();
    this.publish();
  }

  private fadeOutAndDetach(seconds: number): void {
    if (!this.active || !this.master) return;
    const source = this.active; this.active = null; source.node.onended = null;
    const now = this.master.context.currentTime;
    this.master.gain.cancelScheduledValues(now); this.master.gain.setValueAtTime(this.master.gain.value, now); this.master.gain.linearRampToValueAtTime(0, now + seconds);
    window.setTimeout(() => { try { source.node.stop(); source.node.disconnect(); } catch { /* already ended */ } }, seconds * 1000 + 10);
  }

  private stopSource(incrementGeneration: boolean): void {
    if (incrementGeneration) this.generation += 1;
    this.clearTransition();
    if (!this.active) return;
    const source = this.active; this.active = null; source.node.onended = null;
    try { source.node.stop(); source.node.disconnect(); } catch { /* already ended */ }
  }

  private ensureMaster(context: AudioContext): void {
    if (this.master?.context === context) return;
    try { this.master?.disconnect(); } catch { /* old context may be closed */ }
    this.master = context.createGain(); this.master.connect(context.destination);
  }

  private rampMaster(seconds: number, fromSilence = false): void {
    if (!this.master) return;
    const now = this.master.context.currentTime; const target = this.muted ? 0 : effectiveMusicGain(this.volume);
    this.master.gain.cancelScheduledValues(now); this.master.gain.setValueAtTime(fromSilence ? 0 : this.master.gain.value, now); this.master.gain.linearRampToValueAtTime(target, now + seconds);
  }

  private currentTrackId(): MusicTrackId | null { return this.active?.trackId ?? this.selectedTrack; }
  private capturePosition(source: ActiveSource): void {
    const buffer = this.buffers.get(source.trackId);
    if (buffer) this.position = (source.offset + Math.max(0, source.node.context.currentTime - source.startedAt)) % buffer.duration;
  }
  private currentPosition(): number {
    if (!this.active) return this.position;
    const context = this.getContext(); const buffer = this.buffers.get(this.active.trackId);
    return context && buffer ? (this.active.offset + Math.max(0, context.currentTime - this.active.startedAt)) % buffer.duration : this.position;
  }
  private clearTransition(): void { if (this.transitionTimer !== null) { window.clearTimeout(this.transitionTimer); this.transitionTimer = null; } }
  private url(file: string): string { const base = this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`; return `${base}assets/audio/music/${file}`; }
  private publish(): void { (globalThis as typeof globalThis & { __OPEN_LINK_MUSIC__?: MusicDebugState }).__OPEN_LINK_MUSIC__ = this.getDebugState(); }
}
