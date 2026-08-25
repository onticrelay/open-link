export function createUILabel(text: string, className = ''): HTMLSpanElement {
  const label = document.createElement('span');
  label.className = `ui-label ${className}`.trim();
  label.textContent = text;
  return label;
}
