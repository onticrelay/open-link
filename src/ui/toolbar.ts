import { createActionButton, type ActionButtonProps } from './button';
import type { ComponentEvent, ToolbarSnapshot } from './ui-contracts';

export interface ToolbarProps extends ToolbarSnapshot {
  readonly onEvent: (event: ComponentEvent) => void;
  readonly ariaLabel?: string;
}

/** Composes serializable action views with the App-owned callback. */
export function createToolbar(props: ToolbarProps): HTMLElement {
  const toolbar = document.createElement('section');
  toolbar.className = 'ui-toolbar';
  toolbar.setAttribute('role', 'group');
  toolbar.setAttribute('aria-label', props.ariaLabel ?? 'Game actions');
  const rail = document.createElement('div');
  rail.className = 'ui-toolbar__rail';
  rail.setAttribute('aria-hidden', 'true');
  const buttons = document.createElement('div');
  buttons.className = 'ui-toolbar__buttons';
  const pause: ActionButtonProps = { ...props.pause, onEvent: props.onEvent };
  const shuffle: ActionButtonProps = { ...props.shuffle, onEvent: props.onEvent };
  const hint: ActionButtonProps = { ...props.hint, onEvent: props.onEvent };
  const pauseControl = createActionButton(pause);
  const shuffleControl = createActionButton(shuffle);
  const hintControl = createActionButton(hint);
  pauseControl.classList.add('pause'); pauseControl.dataset.testid = 'pause-button';
  shuffleControl.classList.add('shuffle'); shuffleControl.dataset.testid = 'shuffle-button';
  hintControl.classList.add('hint'); hintControl.dataset.testid = 'hint-button';
  shuffleControl.lastElementChild?.setAttribute('data-testid', 'shuffle-count');
  hintControl.lastElementChild?.setAttribute('data-testid', 'hint-count');
  buttons.append(pauseControl, shuffleControl, hintControl);
  toolbar.append(rail, buttons);
  return toolbar;
}
