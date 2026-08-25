import Assets from './assets';
import type { GameSettings } from '../core/settings-storage';
import { createUIButton } from './components/UIButton';
import { createUIDropdown } from './components/UIDropdown';
import { createMenuLayout } from './components/MenuLayout';
import { createUIPanel, panelContentSlot, panelTitleSlot } from './components/UIPanel';
import { createUISlider } from './components/UISlider';
import { createSVGIcon } from './components/SVGIcon';
import { t, type Locale } from '../i18n';

export function createStartMenu(locale: Locale): HTMLElement {
  const menu = document.createElement('section'); menu.className = 'menu screen ui-start-menu'; menu.dataset.testid = 'start-screen';
  menu.innerHTML = `<div class="ui-start-menu__background-layer" aria-hidden="true"><img class="ui-start-menu__background ui-start-menu__background-fallback" alt=""><img class="ui-start-menu__background ui-start-menu__portrait-fallback ui-start-menu__portrait-fallback--standard" alt=""><img class="ui-start-menu__background ui-start-menu__portrait-fallback ui-start-menu__portrait-fallback--tall" alt=""><video class="ui-start-menu__background ui-start-menu__ambient-video ui-start-menu__ambient-video--landscape" autoplay muted loop playsinline preload="auto" tabindex="-1"></video><video class="ui-start-menu__background ui-start-menu__ambient-video ui-start-menu__ambient-video--portrait-standard" autoplay muted loop playsinline preload="auto" tabindex="-1"></video><video class="ui-start-menu__background ui-start-menu__ambient-video ui-start-menu__ambient-video--portrait-tall" autoplay muted loop playsinline preload="auto" tabindex="-1"></video></div><div class="ui-start-menu__ui-layer"><div class="ui-start-menu__canvas" data-testid="start-screen-canvas"><img class="ui-brand-logo ui-start-menu__logo" alt="Open-Link"><p class="ui-start-menu__copyright">${t(locale, 'menu.copyright')}</p></div></div><div class="ui-start-menu__fx-layer" aria-hidden="true"></div>`;
  const fallback = menu.querySelector<HTMLImageElement>('.ui-start-menu__background-fallback')!;
  const video = menu.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video')!;
  fallback.src = Assets.backgrounds.start;
  video.poster = Assets.backgrounds.start;
  video.src = Assets.backgrounds.startAmbient;
  video.muted = true;
  video.defaultMuted = true;
  const standardFallback = menu.querySelector<HTMLImageElement>('.ui-start-menu__portrait-fallback--standard')!;
  const tallFallback = menu.querySelector<HTMLImageElement>('.ui-start-menu__portrait-fallback--tall')!;
  standardFallback.src = 'assets/ui/background/portrait/standard/open-link-start-portrait-9x16.png';
  tallFallback.src = 'assets/ui/background/portrait/tall/open-link-start-portrait-20x9.png';
  const standardVideo = menu.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video--portrait-standard')!;
  const tallVideo = menu.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video--portrait-tall')!;
  standardVideo.poster = standardFallback.src; standardVideo.src = Assets.backgrounds.startAmbientPortraitStandard; standardVideo.muted = true; standardVideo.defaultMuted = true;
  tallVideo.poster = tallFallback.src; tallVideo.src = Assets.backgrounds.startAmbientPortraitTall; tallVideo.muted = true; tallVideo.defaultMuted = true;
  menu.querySelector<HTMLImageElement>('.ui-start-menu__logo')!.src = Assets.branding.openLinkLogo;
  const actions = createMenuLayout('ui-start-menu__actions');
  actions.append(createUIButton({ label: t(locale, 'menu.start'), theme: 'primary', size: 'large', testId: 'play-button', fullWidth: true }), createUIButton({ label: t(locale, 'menu.continue'), theme: 'secondary', size: 'large', testId: 'continue-button', fullWidth: true }), createUIButton({ label: t(locale, 'menu.settings'), theme: 'warning', size: 'large', testId: 'menu-settings-button', fullWidth: true }), createUIButton({ label: t(locale, 'menu.exit'), theme: 'danger', size: 'large', testId: 'exit-button', fullWidth: true }));
  menu.querySelector<HTMLElement>('.ui-start-menu__canvas')!.append(actions); return menu;
}

export function createPauseMenu(locale: Locale): HTMLElement {
  const panel = createUIPanel('pause', t(locale, 'pause.title')); panel.dataset.testid = 'pause-panel'; panel.tabIndex = -1;
  const title = document.createElement('h2'); title.className = 'ui-art-panel__title'; title.textContent = t(locale, 'pause.title'); panelTitleSlot(panel).append(title);
  const actions = createMenuLayout('ui-pause-actions'); actions.dataset.testid = 'pause-menu-actions';
  actions.append(createUIButton({ label: t(locale, 'pause.resume'), theme: 'primary', size: 'large', icon: 'play', testId: 'resume-button', className: 'phone-action phone-action--primary' }), createUIButton({ label: t(locale, 'menu.settings'), theme: 'secondary', size: 'large', icon: 'settings', testId: 'pause-settings-button', className: 'phone-action phone-action--secondary' }), createUIButton({ label: t(locale, 'pause.mainMenu'), theme: 'warning', size: 'large', icon: 'home', testId: 'pause-menu-main-menu-button', className: 'phone-action phone-action--secondary' }));
  panelContentSlot(panel).append(actions); return panel;
}

export function createSettingsMenu(values: GameSettings, locale: Locale, compactRestoreLabel = false): HTMLElement {
  const panel = createUIPanel('settings', t(locale, 'settings.title')); panel.dataset.testid = 'settings-panel'; panel.tabIndex = -1;
  const title = document.createElement('h2'); title.className = 'ui-art-panel__title'; title.textContent = t(locale, 'settings.title'); panelTitleSlot(panel).append(title);
  const controls = document.createElement('div'); controls.className = 'ui-settings-controls';
  const musicControl = createUISlider(t(locale, 'settings.music'), values.musicVolume); musicControl.dataset.testid = 'settings-music';
  const soundControl = createUISlider(t(locale, 'settings.sound'), values.soundVolume); soundControl.dataset.testid = 'settings-sound';
  const languageControl = createUIDropdown(t(locale, 'settings.language'), [{ value: 'zh-CN', text: t(locale, 'settings.chinese') }, { value: 'en', text: t(locale, 'settings.english') }]); languageControl.value = values.language; languageControl.dataset.testid = 'settings-language';
  for (const [label, icon, control] of [[t(locale, 'settings.music'), 'music', musicControl], [t(locale, 'settings.sound'), 'sound', soundControl], [t(locale, 'settings.language'), 'language', languageControl]] as const) { const row = document.createElement('label'); row.className = 'ui-settings-row'; const labelNode = document.createElement('span'); labelNode.className = 'ui-settings-row__label'; labelNode.textContent = label; row.append(createSVGIcon({ src: Assets.icons[icon], label, className: 'ui-settings-row__icon' }), labelNode, control); controls.append(row); }
  const actions = createMenuLayout('ui-settings-actions'); actions.append(createUIButton({ label: t(locale, compactRestoreLabel ? 'settings.restore' : 'settings.restoreDefaults'), theme: 'secondary', size: 'medium', testId: 'settings-default-button', className: 'phone-action phone-action--utility' }), createUIButton({ label: t(locale, 'settings.back'), theme: 'ghost', size: 'medium', icon: 'back', testId: 'settings-back-button', className: 'phone-action phone-action--utility' }));
  panelContentSlot(panel).append(controls, actions); return panel;
}
