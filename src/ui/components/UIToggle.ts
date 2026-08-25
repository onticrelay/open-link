/** Available shared control for future boolean preferences. */
export function createUIToggle(label: string, checked = true): HTMLInputElement {
  const toggle = document.createElement('input'); toggle.className = 'ui-toggle'; toggle.type = 'checkbox'; toggle.checked = checked; toggle.setAttribute('aria-label', label); return toggle;
}
