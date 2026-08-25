import Assets from '../assets';

export type UIPanelTone = 'pause' | 'settings';
export function createUIPanel(tone: UIPanelTone, label: string): HTMLElement {
  const panel = document.createElement('section');
  panel.className = `ui-art-panel ui-art-panel--${tone}`; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', label);
  const shell = document.createElement('img'); shell.className = 'ui-art-panel__shell'; shell.src = Assets.panels[tone]; shell.alt = '';
  const paintedInterior = document.createElement('div'); paintedInterior.className = 'ui-art-panel__painted-interior'; paintedInterior.dataset.testid = `${tone}-painted-interior`; paintedInterior.setAttribute('aria-hidden', 'true');
  const title = document.createElement('div'); title.className = 'ui-art-panel__title-slot';
  const content = document.createElement('div'); content.className = 'ui-art-panel__content';
  panel.append(shell, paintedInterior, title, content);
  return panel;
}

export function panelTitleSlot(panel: HTMLElement): HTMLElement { return panel.querySelector<HTMLElement>('.ui-art-panel__title-slot')!; }
export function panelContentSlot(panel: HTMLElement): HTMLElement { return panel.querySelector<HTMLElement>('.ui-art-panel__content')!; }
