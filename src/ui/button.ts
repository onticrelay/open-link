import Assets from './assets';
import actionHint from '../../art/ui/icons/actions/hint.svg';
import actionPause from '../../art/ui/icons/actions/pause.svg';
import actionShuffle from '../../art/ui/icons/actions/shuffle.svg';
import { createUIButton, type UIButtonProps } from './components/UIButton';
import type { ComponentEvent, ComponentId, IconName, UiIntent } from './ui-contracts';

export interface ButtonProps { readonly id: ComponentId; readonly variant: 'primary' | 'secondary' | 'tertiary' | 'danger'; readonly size: 'compact' | 'standard' | 'toolbar'; readonly intent: UiIntent; readonly icon?: IconName; readonly badge?: string; readonly disabled?: boolean; readonly children: string; readonly ariaDescription?: string; readonly onEvent: (event: ComponentEvent) => void; }
export interface IconButtonProps { readonly id: ComponentId; readonly icon: IconName; readonly label: string; readonly variant: 'toolbar' | 'settings' | 'danger'; readonly disabled?: boolean; readonly badge?: string; readonly intent: UiIntent; readonly onEvent: (event: ComponentEvent) => void; }
export interface ActionButtonProps { readonly id: ComponentId; readonly icon: IconName; readonly label: string; readonly variant: 'primary' | 'secondary' | 'tertiary'; readonly badge?: string; readonly disabled?: boolean; readonly intent: UiIntent; readonly onEvent: (event: ComponentEvent) => void; }

const themeFor = (variant: string): NonNullable<UIButtonProps['theme']> => variant === 'danger' ? 'danger' : variant === 'tertiary' || variant === 'settings' ? 'ghost' : variant === 'secondary' ? 'secondary' : 'primary';
const toolbarThemeFor = (variant: ActionButtonProps['variant']): NonNullable<UIButtonProps['theme']> => variant === 'tertiary' ? 'ghost' : variant === 'secondary' ? 'warning' : 'primary';
const actionIcons = { pause: actionPause, shuffle: actionShuffle, hint: actionHint } as const;
const actionIcon = (icon: IconName): string | undefined => icon in actionIcons ? actionIcons[icon as keyof typeof actionIcons] : icon === 'settings' ? Assets.icons.settings : undefined;

function bind(button: HTMLButtonElement, id: ComponentId, intent: UiIntent, onEvent: (event: ComponentEvent) => void, badge?: string): HTMLButtonElement {
  button.dataset.componentId = id;
  button.addEventListener('click', () => { if (!button.disabled) onEvent({ source: id, intent }); });
  if (badge !== undefined) { const marker = document.createElement('span'); marker.className = 'ui-control__badge'; marker.setAttribute('aria-hidden', 'true'); marker.textContent = badge; button.append(marker); }
  return button;
}

/** Compatibility adapters now delegate to the sole SVG UIButton implementation. */
export function createButton(props: ButtonProps): HTMLButtonElement { const button = createUIButton({ label: props.children, iconSrc: props.icon ? actionIcon(props.icon) : undefined, theme: themeFor(props.variant), size: props.size === 'compact' ? 'small' : 'medium', disabled: props.disabled, className: 'ui-button' }); if (props.ariaDescription) button.setAttribute('aria-description', props.ariaDescription); return bind(button, props.id, props.intent, props.onEvent, props.badge); }
export function createIconButton(props: IconButtonProps): HTMLButtonElement { return bind(createUIButton({ iconSrc: actionIcon(props.icon), theme: themeFor(props.variant), size: 'small', disabled: props.disabled, ariaLabel: props.label, iconOnly: true, className: 'ui-icon-button' }), props.id, props.intent, props.onEvent, props.badge); }
export function createActionButton(props: ActionButtonProps): HTMLButtonElement { return bind(createUIButton({ label: props.label, iconSrc: actionIcon(props.icon), theme: toolbarThemeFor(props.variant), variant: 'toolbar', size: 'small', disabled: props.disabled, ariaLabel: props.label, className: 'ui-action-button' }), props.id, props.intent, props.onEvent, props.badge); }
