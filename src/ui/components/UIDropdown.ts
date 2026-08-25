export function createUIDropdown(label: string, options: readonly { value: string; text: string }[]): HTMLSelectElement {
  const select = document.createElement('select'); select.className = 'ui-dropdown'; select.setAttribute('aria-label', label);
  for (const { value, text } of options) { const option = document.createElement('option'); option.value = value; option.textContent = text; select.append(option); }
  return select;
}
