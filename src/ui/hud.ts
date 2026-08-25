import Assets from './assets';
import { createProgressBar } from './progress-bar';
import type { ComponentEvent, HudSnapshot, MetricView } from './ui-contracts';

export interface HUDProps extends HudSnapshot {
  readonly onEvent: (event: ComponentEvent) => void;
}

function createLogo(logo: HudSnapshot['logo']): HTMLElement {
  const brand = document.createElement('div');
  brand.className = 'ui-hud__brand';
  const logoImage = document.createElement('img');
  logoImage.className = 'ui-brand-logo ui-hud__logo';
  logoImage.src = Assets.branding.openLinkLogo;
  logoImage.alt = logo.label;
  brand.append(logoImage);
  return brand;
}

function createMetric(metric: MetricView, className: string): HTMLElement {
  const item = document.createElement('dl');
  item.className = `ui-hud__metric ${className}`;
  if (metric.tone) item.dataset.tone = metric.tone;
  const term = document.createElement('dt');
  term.textContent = metric.label;
  const value = document.createElement('dd');
  value.textContent = metric.value;
  item.append(term, value);
  return item;
}

/** Composes the supplied HUD snapshot and forwards the App-owned callback unchanged. */
export function createHud(props: HUDProps): HTMLElement {
  const hud = document.createElement('header');
  hud.className = 'ui-hud';

  const phoneHud = document.createElement('div');
  phoneHud.className = 'ui-hud__phone';
  const phoneStage = document.createElement('span');
  phoneStage.className = 'ui-hud__phone-stage';
  phoneStage.textContent = props.progress.label;
  const phoneTime = document.createElement('span');
  phoneTime.className = 'ui-hud__phone-time';
  const phoneTimeLabel = document.createElement('small');
  phoneTimeLabel.className = 'ui-hud__phone-time-label';
  phoneTimeLabel.textContent = props.timeLabel ?? '';
  const phoneTimeValue = document.createElement('strong');
  phoneTimeValue.className = 'ui-hud__phone-time-value';
  phoneTimeValue.textContent = props.progress.valueText;
  phoneTime.append(phoneTimeLabel, phoneTimeValue);
  const phoneProgress = document.createElement('div');
  phoneProgress.className = 'ui-hud__phone-progress';
  phoneProgress.append(createProgressBar(props.progress));
  phoneHud.append(phoneStage, phoneTime, phoneProgress);

  hud.append(createLogo(props.logo));

  const worldStage = document.createElement('div');
  worldStage.className = 'ui-hud__world-stage';
  const stage = document.createElement('span');
  stage.className = 'ui-hud__stage';
  stage.textContent = props.progress.label;
  worldStage.append(stage);
  hud.append(worldStage);

  const progress = document.createElement('div');
  progress.className = 'ui-hud__progress-time';
  progress.append(createProgressBar(props.progress));
  hud.append(progress);

  const [score, best] = props.metrics;
  if (score) hud.append(createMetric(score, 'ui-hud__score'));
  if (best) hud.append(createMetric(best, 'ui-hud__best'));
  hud.append(phoneHud);

  return hud;
}
