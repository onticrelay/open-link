import { afterEach, describe, expect, it } from 'vitest';
import { createSelectionRuntime } from '../src/ui/selection';

class FakeClassList {
  private readonly values = new Set<string>();
  add(...names: string[]): void { names.forEach((name) => this.values.add(name)); }
  remove(...names: string[]): void { names.forEach((name) => this.values.delete(name)); }
  contains(name: string): boolean { return this.values.has(name); }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly classList = new FakeClassList();
  className = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  remove(): void { /* no-op for isolated layer tests */ }
}

const originalDocument = globalThis.document;
function installFakeDocument(): void { Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tagName: string) => new FakeElement(tagName) } }); }
afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

describe('Selection runtime', () => {
  it('renders supplied selected and hint markers, then clears them without owning game state', () => {
    installFakeDocument();
    const selected = new FakeElement('button') as unknown as HTMLButtonElement;
    const hinted = new FakeElement('button') as unknown as HTMLButtonElement;
    const runtime = createSelectionRuntime();
    runtime.update({ selected: { row: 0, col: 1 }, hint: { start: { row: 1, col: 0 }, end: { row: 1, col: 1 } } }, ({ row, col }) => {
      if (row === 0 && col === 1) return selected;
      if (row === 1 && col === 0) return hinted;
      return null;
    });
    expect((selected as unknown as FakeElement).classList.contains('selected')).toBe(true);
    expect((selected as unknown as FakeElement).getAttribute('aria-pressed')).toBe('true');
    expect((hinted as unknown as FakeElement).classList.contains('hinted')).toBe(true);
    runtime.clear();
    expect((selected as unknown as FakeElement).classList.contains('selected')).toBe(false);
    expect((selected as unknown as FakeElement).getAttribute('aria-pressed')).toBe('false');
    expect((hinted as unknown as FakeElement).classList.contains('hinted')).toBe(false);
  });
});
