export type ParticleTone = 'cream' | 'gold' | 'cyan' | 'orange';

export interface ParticleSpec {
  angle: number;
  distance: number;
  size: number;
  tone: ParticleTone;
}

const tones: readonly ParticleTone[] = ['cream', 'gold', 'cyan', 'orange'];

export function createParticleSpecs(count: number, random: () => number = Math.random): ParticleSpec[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = random() * Math.PI * 2;
    return {
      angle,
      distance: 15 + random() * 25,
      size: 4 + random() * 4,
      tone: tones[index % tones.length]!,
    };
  });
}

export class ParticleEffects {
  private readonly layer: HTMLDivElement;
  private readonly particles = new Set<HTMLElement>();
  private readonly cleanupTimers = new Map<HTMLElement, number>();
  private winTimer: number | null = null;

  constructor(private readonly host: HTMLElement) {
    this.layer = document.createElement('div');
    this.layer.className = 'effects-layer';
    this.layer.dataset.testid = 'effects-layer';
    host.append(this.layer);
  }

  get count(): number { return this.particles.size; }

  spawnMatch(tiles: readonly HTMLElement[]): void {
    tiles.slice(0, 2).forEach((tile) => this.spawnAt(tile, createParticleSpecs(4), 'match-particle'));
  }

  playWin(board: HTMLElement): void {
    this.clear();
    this.host.classList.add('win-feedback');
    const boardRect = board.getBoundingClientRect();
    const layerRect = this.layer.getBoundingClientRect();
    const specs = createParticleSpecs(20);
    specs.forEach((spec, index) => {
      const side = index % 4;
      const progress = ((index % 5) + .5) / 5;
      const x = side === 0 || side === 2
        ? boardRect.left - layerRect.left + boardRect.width * progress
        : side === 1 ? boardRect.right - layerRect.left + 4 : boardRect.left - layerRect.left - 4;
      const y = side === 1 || side === 3
        ? boardRect.top - layerRect.top + boardRect.height * progress
        : side === 0 ? boardRect.top - layerRect.top - 4 : boardRect.bottom - layerRect.top + 4;
      this.spawn(spec, x, y, 'win-particle');
    });
    this.winTimer = window.setTimeout(() => { this.host.classList.remove('win-feedback'); this.winTimer = null; }, 710);
  }

  clear(): void {
    this.particles.forEach((particle) => this.remove(particle));
    if (this.winTimer !== null) { window.clearTimeout(this.winTimer); this.winTimer = null; }
    this.host.classList.remove('win-feedback');
  }

  private spawnAt(tile: HTMLElement, specs: readonly ParticleSpec[], className: string): void {
    const tileRect = tile.getBoundingClientRect();
    const layerRect = this.layer.getBoundingClientRect();
    const x = tileRect.left - layerRect.left + tileRect.width / 2;
    const y = tileRect.top - layerRect.top + tileRect.height / 2;
    specs.forEach((spec) => this.spawn(spec, x, y, className));
  }

  private spawn(spec: ParticleSpec, x: number, y: number, className: string): void {
    const particle = document.createElement('i');
    particle.className = `effect-particle ${className}`;
    particle.dataset.testid = className;
    particle.style.setProperty('--particle-origin-x', `${x}px`);
    particle.style.setProperty('--particle-origin-y', `${y}px`);
    particle.style.setProperty('--particle-offset-x', `${Math.cos(spec.angle) * spec.distance}px`);
    particle.style.setProperty('--particle-offset-y', `${Math.sin(spec.angle) * spec.distance}px`);
    particle.style.setProperty('--particle-size', `${spec.size}px`);
    particle.dataset.tone = spec.tone;
    this.layer.append(particle); this.particles.add(particle);
    particle.addEventListener('animationend', () => this.remove(particle), { once: true });
    this.cleanupTimers.set(particle, window.setTimeout(() => this.remove(particle), className === 'win-particle' ? 760 : 440));
  }

  private remove(particle: HTMLElement): void {
    const timer = this.cleanupTimers.get(particle);
    if (timer !== undefined) window.clearTimeout(timer);
    this.cleanupTimers.delete(particle); this.particles.delete(particle); particle.remove();
  }
}
