export function createUISlider(label: string, value: number): HTMLInputElement {
  const slider = document.createElement('input');
  slider.className = 'ui-slider'; slider.type = 'range'; slider.min = '0'; slider.max = '100'; slider.value = String(value); slider.setAttribute('aria-label', label);
  return slider;
}
