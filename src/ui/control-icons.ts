const icon = (paths: string): string => `<svg class="control-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${paths}</svg>`;

export const hintIcon = icon('<circle cx="10.5" cy="10.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 15 4.2 4.2M8.4 10.5h4.2M10.5 8.4v4.2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/>');
export const shuffleIcon = icon('<path d="M4 7h3.2c3.4 0 3.7 10 7.1 10H17M17 17l2.8-2.8L17 11.4M4 17h3.2c1.1 0 1.9-1.1 2.7-2.7M14.3 7H17M17 7l2.8 2.8L17 12.6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>');
export const pauseIcon = icon('<path d="M8 5.5v13M16 5.5v13" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.4"/>');
export const playIcon = icon('<path d="m8.5 5.5 10 6.5-10 6.5z" fill="currentColor"/>');
export const timerIcon = icon('<circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M9 3h6M12 9v4l2.7 1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"/>');
export const settingsIcon = icon('<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m19 13.4 1.2 1-.9 2.2-1.6-.1a7.8 7.8 0 0 1-1.2 1.2l.1 1.6-2.2.9-1-1.2a7.7 7.7 0 0 1-1.7 0l-1 1.2-2.2-.9.1-1.6a7.8 7.8 0 0 1-1.2-1.2l-1.6.1-.9-2.2 1.2-1a7.7 7.7 0 0 1 0-1.7l-1.2-1 .9-2.2 1.6.1a7.8 7.8 0 0 1 1.2-1.2l-.1-1.6 2.2-.9 1 1.2a7.7 7.7 0 0 1 1.7 0l1-1.2 2.2.9-.1 1.6a7.8 7.8 0 0 1 1.2 1.2l1.6-.1.9 2.2-1.2 1a7.7 7.7 0 0 1 0 1.7Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.4"/>');

const icons: Readonly<Record<string, string>> = {
  hint: hintIcon,
  shuffle: shuffleIcon,
  pause: pauseIcon,
  play: playIcon,
  timer: timerIcon,
  settings: settingsIcon,
};

/** Returns markup only for the existing, approved control icon set. */
export function controlIconMarkup(name: string): string | null {
  return icons[name] ?? null;
}
