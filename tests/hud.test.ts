import { afterEach, describe, expect, it } from 'vitest';
import { createHud } from '../src/ui/hud';
import { createThemeBadge } from '../src/ui/theme-badge';
import type { HudSnapshot } from '../src/ui/ui-contracts';

class FakeStyle {
  readonly values = new Map<string, string>();
  setProperty(name: string, value: string): void { this.values.set(name, value); }
  getPropertyValue(name: string): string { return this.values.get(name) ?? ''; }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly dataset: Record<string, string> = {};
  readonly listeners = new Map<string, Array<() => void>>();
  readonly style = new FakeStyle();
  className = '';
  textContent = '';
  type = '';
  disabled = false;
  src = '';
  alt = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
  addEventListener(type: string, listener: () => void): void { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]); }
  click(): void { this.listeners.get('click')?.forEach((listener) => listener()); }
}

const originalDocument = globalThis.document;

function installFakeDocument(): void {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tagName: string) => new FakeElement(tagName) } });
}

afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

const snapshot = (): HudSnapshot => ({
  logo: { label: 'Open-Link', avatar: { id: 'avatar', url: '/avatar.png', alt: '' }, subtitle: 'Cozy Puzzle' },
  theme: { themeId: 'forest', label: 'Forest', icon: 'forest-icon', accentToken: '--color-theme-accent' },
  progress: { id: 'stage-progress', value: 48, min: 0, max: 150, label: 'Level progress', valueText: '48 / 150', tone: 'progress' },
  metrics: [{ label: 'Score', value: '1,200' }, { label: 'Best', value: '2,000', tone: 'positive' }, { label: 'Moves', value: '18' }],
  settings: { id: 'hud.settings', icon: 'timer', label: 'Settings', variant: 'settings', intent: { type: 'settings-requested' } },
});

describe('ThemeBadge', () => {
  it('renders supplied theme data without resolving external metadata', () => {
    installFakeDocument();
    const badge = createThemeBadge(snapshot().theme) as unknown as FakeElement;
    expect(badge.className).toBe('ui-theme-badge');
    expect(badge.dataset.themeId).toBe('forest');
    expect(badge.style.getPropertyValue('--theme-badge-accent')).toBe('var(--color-theme-accent)');
    expect(badge.children[0]?.textContent).toBe('forest-icon');
    expect(badge.children[1]?.textContent).toBe('Forest');
  });
});

describe('HUD', () => {
  it('composes every supplied HUD view with semantic metrics and no derived values', () => {
    installFakeDocument();
    const hud = createHud({ ...snapshot(), onEvent: () => undefined }) as unknown as FakeElement;
    const [brand, worldStage, progress, score, best] = hud.children;
    expect(hud.tagName).toBe('header');
    expect(brand?.children[0]?.src).toContain('assets/ui/branding/open-link-logo-v1.png');
    expect(brand?.children[0]?.alt).toBe('Open-Link');
    expect(brand?.children).toHaveLength(1);
    expect(worldStage?.children).toHaveLength(1);
    expect(worldStage?.children[0]?.textContent).toBe('Level progress');
    expect(progress?.children[0]?.children[2]?.textContent).toBe('48 / 150');
    expect(score?.tagName).toBe('dl');
    expect(score?.children[1]?.textContent).toBe('1,200');
    expect(best?.children[1]?.textContent).toBe('2,000');
    expect(hud.children).toHaveLength(6);
    expect(hud.children[5]?.className).toBe('ui-hud__phone');
    expect(hud.children[5]?.children[0]?.textContent).toBe('Level progress');
    expect(hud.children[5]?.children[1]?.children[0]?.textContent).toBe('');
    expect(hud.children[5]?.children[1]?.children[1]?.textContent).toBe('48 / 150');
  });

  it('renders updated supplied snapshot values without retaining prior values', () => {
    installFakeDocument();
    const initial = snapshot();
    const updated: HudSnapshot = { ...initial, metrics: [{ label: 'Score', value: '1,250' }, ...initial.metrics.slice(1)] };
    const hud = createHud({ ...updated, onEvent: () => undefined }) as unknown as FakeElement;
    expect(hud.children[3]?.children[1]?.textContent).toBe('1,250');
  });
});
