import { afterEach, describe, expect, it } from 'vitest';
import { createToolbar } from '../src/ui/toolbar';
import type { ComponentEvent, ToolbarSnapshot } from '../src/ui/ui-contracts';

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly dataset: Record<string, string> = {};
  readonly listeners = new Map<string, Array<() => void>>();
  readonly classList = { add: (..._names: string[]): void => undefined };
  className = '';
  type = '';
  disabled = false;
  innerHTML = '';
  textContent = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
  addEventListener(type: string, listener: () => void): void { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]); }
  click(): void { this.listeners.get('click')?.forEach((listener) => listener()); }
}

const originalDocument = globalThis.document;
function installFakeDocument(): void { Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: (tagName: string) => new FakeElement(tagName) } }); }
afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

const snapshot = (): ToolbarSnapshot => ({
  pause: { id: 'toolbar.pause', icon: 'pause', label: 'Pause', variant: 'tertiary', intent: { type: 'pause' } },
  shuffle: { id: 'toolbar.shuffle', icon: 'shuffle', label: 'Shuffle', variant: 'secondary', badge: '2', intent: { type: 'shuffle-requested' } },
  hint: { id: 'toolbar.hint', icon: 'hint', label: 'Hint', variant: 'primary', intent: { type: 'hint-requested' } },
});

describe('Toolbar', () => {
  it('adapts all supplied serializable views into one labelled action group', () => {
    installFakeDocument();
    const toolbar = createToolbar({ ...snapshot(), onEvent: () => undefined }) as unknown as FakeElement;
    expect(toolbar.tagName).toBe('section');
    expect(toolbar.getAttribute('role')).toBe('group');
    expect(toolbar.getAttribute('aria-label')).toBe('Game actions');
    expect(toolbar.children).toHaveLength(2);
    expect(toolbar.children[0]?.className).toBe('ui-toolbar__rail');
    const controls = toolbar.children[1]?.children ?? [];
    expect(controls.map(({ dataset }) => dataset.componentId)).toEqual(['toolbar.pause', 'toolbar.shuffle', 'toolbar.hint']);
    expect(controls.map((control) => control.getAttribute('aria-label'))).toEqual(['Pause', 'Shuffle', 'Hint']);
    expect(controls.map(({ className }) => className.includes('ol-button--toolbar'))).toEqual([true, true, true]);
    expect(controls.map(({ className }) => className.match(/ol-button--(?:ghost|warning|primary)/)?.[0])).toEqual(['ol-button--ghost', 'ol-button--warning', 'ol-button--primary']);
  });

  it('forwards each action as its deterministic ComponentEvent', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const toolbar = createToolbar({ ...snapshot(), onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    toolbar.children[1]?.children.forEach((control) => control.click());
    expect(events.map(({ source, intent }) => ({ source, type: intent.type }))).toEqual([
      { source: 'toolbar.pause', type: 'pause' }, { source: 'toolbar.shuffle', type: 'shuffle-requested' }, { source: 'toolbar.hint', type: 'hint-requested' },
    ]);
  });
});
