import { afterEach, describe, expect, it } from 'vitest';
import { createProgressBar } from '../src/ui/progress-bar';

class FakeStyle {
  readonly values = new Map<string, string>();
  setProperty(name: string, value: string): void { this.values.set(name, value); }
  getPropertyValue(name: string): string { return this.values.get(name) ?? ''; }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly style = new FakeStyle();
  className = '';
  id = '';
  textContent = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
}

const originalDocument = globalThis.document;

function installFakeDocument(): void {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: (tagName: string) => new FakeElement(tagName) },
  });
}

afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

describe('ProgressBar primitive', () => {
  it('renders supplied values and accessible determinate progress semantics', () => {
    installFakeDocument();
    const progress = createProgressBar({ id: 'stage-progress', value: 3, min: 1, max: 5, label: 'Stage progress', valueText: '3 of 5', tone: 'progress' }) as unknown as FakeElement;
    const [label, track, valueText] = progress.children;
    expect(progress.id).toBe('stage-progress');
    expect(progress.className).toBe('ui-progress-bar ui-progress-bar--progress');
    expect(label?.textContent).toBe('Stage progress');
    expect(valueText?.textContent).toBe('3 of 5');
    expect(track?.getAttribute('role')).toBe('progressbar');
    expect(track?.getAttribute('aria-label')).toBe('Stage progress');
    expect(track?.getAttribute('aria-valuemin')).toBe('1');
    expect(track?.getAttribute('aria-valuemax')).toBe('5');
    expect(track?.getAttribute('aria-valuenow')).toBe('3');
    expect(track?.getAttribute('aria-valuetext')).toBe('3 of 5');
    expect(track?.children[0]?.style.getPropertyValue('--progress-ratio')).toBe('0.5');
  });

  it('clamps the supplied value to the documented range without changing that range', () => {
    installFakeDocument();
    const progress = createProgressBar({ id: 'remaining', value: 120, min: 0, max: 100, label: 'Remaining time', valueText: 'Over limit', tone: 'critical' }) as unknown as FakeElement;
    const track = progress.children[1]!;
    expect(track.getAttribute('aria-valuemin')).toBe('0');
    expect(track.getAttribute('aria-valuemax')).toBe('100');
    expect(track.getAttribute('aria-valuenow')).toBe('100');
    expect(track.children[0]?.style.getPropertyValue('--progress-ratio')).toBe('1');
  });
});
