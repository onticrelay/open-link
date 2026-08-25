import type { ComponentId, UiChild } from './ui-contracts';

export interface PanelProps {
  readonly id?: ComponentId;
  readonly size: 'small' | 'medium' | 'large';
  readonly elevation?: 'flat' | 'raised';
  readonly label?: string;
  readonly children: UiChild[];
}

export interface DividerProps {
  readonly orientation: 'horizontal' | 'vertical';
  readonly decorative?: boolean;
}

/** Creates a noninteractive grouping surface. A landmark is created only for labelled content. */
export function createPanel(props: PanelProps): HTMLElement {
  const panel = document.createElement(props.label ? 'section' : 'div');
  panel.className = `ui-panel ui-panel--${props.size} ui-panel--${props.elevation ?? 'flat'}`;
  if (props.id) panel.id = props.id;
  if (props.label) panel.setAttribute('aria-label', props.label);
  panel.append(...(props.children as (Node | string)[]));
  return panel;
}

/** Creates a presentation-only divider with the documented separator semantics. */
export function createDivider(props: DividerProps): HTMLDivElement {
  const divider = document.createElement('div');
  divider.className = `ui-divider ui-divider--${props.orientation}`;
  if (props.decorative) divider.setAttribute('aria-hidden', 'true');
  else {
    divider.setAttribute('role', 'separator');
    divider.setAttribute('aria-orientation', props.orientation);
  }
  return divider;
}
