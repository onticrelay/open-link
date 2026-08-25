import { afterEach, describe, expect, it } from 'vitest';
import { createDivider, createPanel } from '../src/ui/panel';

class FakeElement {
  readonly attributes = new Map<string, string>();
  readonly children: Array<FakeElement | string> = [];
  className = '';
  id = '';
  constructor(readonly tagName: string) {}
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  getAttribute(name: string): string | null { return this.attributes.get(name) ?? null; }
  append(...children: Array<FakeElement | string>): void { this.children.push(...children); }
}

const originalDocument = globalThis.document;

function installFakeDocument(): void {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: (tagName: string) => new FakeElement(tagName) },
  });
}

afterEach(() => Object.defineProperty(globalThis, 'document', { configurable: true, value: originalDocument }));

describe('Panel primitive', () => {
  it('renders a labelled semantic section with supplied children and variants', () => {
    installFakeDocument();
    const child = new FakeElement('p');
    const panel = createPanel({ id: 'summary', size: 'large', elevation: 'raised', label: 'Game summary', children: [child, 'Ready'] }) as unknown as FakeElement;
    expect(panel.tagName).toBe('section');
    expect(panel.id).toBe('summary');
    expect(panel.className).toBe('ui-panel ui-panel--large ui-panel--raised');
    expect(panel.getAttribute('aria-label')).toBe('Game summary');
    expect(panel.children).toEqual([child, 'Ready']);
  });

  it('uses a non-landmark container for unlabelled content', () => {
    installFakeDocument();
    const panel = createPanel({ size: 'small', children: [] }) as unknown as FakeElement;
    expect(panel.tagName).toBe('div');
    expect(panel.className).toBe('ui-panel ui-panel--small ui-panel--flat');
    expect(panel.getAttribute('aria-label')).toBeNull();
  });
});

describe('Divider primitive', () => {
  it('renders a semantic separator in either documented orientation', () => {
    installFakeDocument();
    const divider = createDivider({ orientation: 'vertical' }) as unknown as FakeElement;
    expect(divider.className).toBe('ui-divider ui-divider--vertical');
    expect(divider.getAttribute('role')).toBe('separator');
    expect(divider.getAttribute('aria-orientation')).toBe('vertical');
  });

  it('hides decorative dividers from assistive technology', () => {
    installFakeDocument();
    const divider = createDivider({ orientation: 'horizontal', decorative: true }) as unknown as FakeElement;
    expect(divider.getAttribute('aria-hidden')).toBe('true');
    expect(divider.getAttribute('role')).toBeNull();
  });
});
