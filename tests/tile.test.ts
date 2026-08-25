import { afterEach, describe, expect, it } from 'vitest';
import { createTileRuntime } from '../src/ui/tile';
import type { ComponentEvent } from '../src/ui/ui-contracts';

class FakeClassList {
  private readonly values = new Set<string>();
  add(...names: string[]): void { names.forEach((name) => this.values.add(name)); }
  remove(...names: string[]): void { names.forEach((name) => this.values.delete(name)); }
  contains(name: string): boolean { return this.values.has(name); }
  toggle(name: string, force?: boolean): boolean { const enabled = force ?? !this.values.has(name); if (enabled) this.values.add(name); else this.values.delete(name); return enabled; }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly classList = new FakeClassList();
  readonly dataset: Record<string, string> = {};
  readonly listeners = new Map<string, Array<() => void>>();
  className = ''; disabled = false; draggable = false; tabIndex = 0; textContent = ''; type = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
  replaceChildren(...children: FakeElement[]): void { this.children.splice(0, this.children.length, ...children); }
  addEventListener(type: string, listener: () => void): void { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]); }
  emit(type: string): void { this.listeners.get(type)?.forEach((listener) => listener()); }
  remove(): void { /* no-op for isolated primitive tests */ }
}

const originalDocument = globalThis.document;
function installFakeDocument(): void { Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tagName: string) => new FakeElement(tagName) } }); }
afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

describe('Tile runtime', () => {
  it('renders snapshot state and emits only its coordinate intent', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const runtime = createTileRuntime({ coordinate: { row: 2, col: 3 }, tile: { id: 'sushi', asset: { id: 'sushi', url: '', alt: '' }, accessibleName: 'sushi, row 3, column 4' }, selected: true, hinted: true, disabled: false, animation: { phase: 'idle' }, onEvent: (event) => events.push(event) });
    const tile = runtime.element as unknown as FakeElement;
    expect(tile.className).toBe('tile');
    expect(tile.dataset).toMatchObject({ row: '2', col: '3', tileId: 'sushi', assetState: 'fallback' });
    expect(tile.getAttribute('aria-label')).toBe('sushi, row 3, column 4');
    expect(tile.getAttribute('aria-pressed')).toBe('true');
    expect(tile.classList.contains('selected')).toBe(false);
    expect(tile.classList.contains('hinted')).toBe(false);
    expect(tile.children[0]?.className).toBe('missing-tile');
    tile.emit('pointerup');
    expect(events).toEqual([{ source: 'tile:2:3', intent: { type: 'select-tile', coordinate: { row: 2, col: 3 } } }]);
  });
});
