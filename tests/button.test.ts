import { afterEach, describe, expect, it } from 'vitest';
import { createActionButton, createButton, createIconButton } from '../src/ui/button';
import type { ComponentEvent } from '../src/ui/ui-contracts';

class FakeClassList {
  private readonly values = new Set<string>();
  add(...names: string[]): void { names.forEach((name) => this.values.add(name)); }
  contains(name: string): boolean { return this.values.has(name); }
}

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly classList = new FakeClassList();
  readonly dataset: Record<string, string> = {};
  readonly listeners = new Map<string, Array<() => void>>();
  className = '';
  disabled = false;
  innerHTML = '';
  textContent = '';
  type = '';

  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: FakeElement[]): void { this.children.push(...children); }
  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  click(): void { this.listeners.get('click')?.forEach((listener) => listener()); }
}

const originalDocument = globalThis.document;

function installFakeDocument(): void {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: (tagName: string) => new FakeElement(tagName) },
  });
}

afterEach(() => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument });
});

describe('Button primitive', () => {
  it('renders a semantic button and emits the supplied intent with its stable source', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const button = createButton({ id: 'toolbar.hint', variant: 'primary', size: 'standard', intent: { type: 'hint-requested' }, icon: 'hint', badge: '2', children: 'Hint', ariaDescription: 'Uses one hint', onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    expect(button.tagName).toBe('button');
    expect(button.type).toBe('button');
    expect(button.className).toContain('ol-button--primary');
    expect(button.className).toContain('ol-button--medium');
    expect(button.dataset.componentId).toBe('toolbar.hint');
    expect(button.getAttribute('aria-description')).toBe('Uses one hint');
    expect(button.children.map(({ className }) => className)).toEqual(['ol-button__surface', 'ol-button__content', 'ui-control__badge']);
    expect(button.children[1]?.className).toBe('ol-button__content');
    expect(button.children[2]?.textContent).toBe('2');
    button.click();
    expect(events).toEqual([{ source: 'toolbar.hint', intent: { type: 'hint-requested' } }]);
  });

  it('does not emit a ComponentEvent while disabled', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const button = createButton({ id: 'toolbar.hint', variant: 'danger', size: 'compact', intent: { type: 'hint-requested' }, disabled: true, children: 'Hint', onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    expect(button.disabled).toBe(true);
    button.click();
    expect(events).toEqual([]);
  });
});

describe('IconButton primitive', () => {
  it('uses its label as the accessible name and emits the supplied intent unchanged', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const button = createIconButton({ id: 'toolbar.pause', icon: 'pause', label: 'Pause game', variant: 'toolbar', badge: '1', intent: { type: 'pause' }, onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    expect(button.tagName).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Pause game');
    expect(button.children.map(({ className }) => className)).toEqual(['ol-button__surface', 'ol-button__content', 'ui-control__badge']);
    button.click();
    expect(events).toEqual([{ source: 'toolbar.pause', intent: { type: 'pause' } }]);
  });

  it('does not emit when disabled', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const button = createIconButton({ id: 'toolbar.settings', icon: 'timer', label: 'Settings', variant: 'settings', disabled: true, intent: { type: 'settings-requested' }, onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    button.click();
    expect(events).toEqual([]);
  });
});

describe('ActionButton primitive', () => {
  it('keeps a visible short label while using its icon as the primary control affordance', () => {
    installFakeDocument();
    const events: ComponentEvent[] = [];
    const button = createActionButton({ id: 'toolbar.shuffle', icon: 'shuffle', label: 'Shuffle', variant: 'secondary', badge: '1', intent: { type: 'shuffle-requested' }, onEvent: (event) => events.push(event) }) as unknown as FakeElement;
    expect(button.className).toContain('ol-button--toolbar');
    expect(button.className).toContain('ol-button--warning');
    expect(button.getAttribute('aria-label')).toBe('Shuffle');
    expect(button.children.map(({ className }) => className)).toEqual(['ol-button__surface', 'ol-button__content', 'ui-control__badge']);
    expect(button.children[1]?.className).toBe('ol-button__content');
    button.click();
    expect(events).toEqual([{ source: 'toolbar.shuffle', intent: { type: 'shuffle-requested' } }]);
  });
});
