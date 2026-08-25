import { afterEach, describe, expect, it } from 'vitest';
import { createBoard } from '../src/ui/board';

class FakeStyle {
  readonly values = new Map<string, string>();
  setProperty(name: string, value: string): void { this.values.set(name, value); }
  getPropertyValue(name: string): string { return this.values.get(name) ?? ''; }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style = new FakeStyle();
  className = '';
  id = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
}

const originalDocument = globalThis.document;
function installFakeDocument(): void { Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tagName: string) => new FakeElement(tagName) } }); }
afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

describe('Board frame', () => {
  it('renders only the supplied BoardView geometry as stable future Tile slots', () => {
    installFakeDocument();
    const board = createBoard({
      id: 'game-board',
      grid: [[{ id: 'acorn', asset: { id: 'acorn', url: '/acorn.png', alt: '' }, accessibleName: 'acorn, row 1, column 1' }, null], [null, { id: 'owl', asset: { id: 'owl', url: '/owl.png', alt: '' }, accessibleName: 'owl, row 2, column 2' }]],
      selected: { row: 0, col: 0 }, hint: null, path: null, inputEnabled: true, animation: { phase: 'idle' }, onEvent: () => undefined,
    }) as unknown as FakeElement;
    const field = board.children[0]?.children[0];
    expect(board.tagName).toBe('section');
    expect(board.id).toBe('game-board');
    expect(board.dataset.inputEnabled).toBe('true');
    expect(field?.getAttribute('role')).toBe('grid');
    expect(field?.getAttribute('aria-label')).toBe('Game board');
    expect(field?.style.getPropertyValue('--board-rows')).toBe('2');
    expect(field?.style.getPropertyValue('--board-columns')).toBe('2');
    expect(field?.children).toHaveLength(2);
    expect(field?.children[0]?.children.map((slot) => slot.dataset.occupied)).toEqual(['true', 'false']);
    expect(field?.children[1]?.children.map((slot) => slot.dataset.occupied)).toEqual(['false', 'true']);
  });
});
