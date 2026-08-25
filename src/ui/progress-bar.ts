import type { ComponentId } from './ui-contracts';

export interface ProgressBarDescriptor {
  readonly id: ComponentId;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly label: string;
  readonly valueText: string;
  readonly tone: 'progress' | 'warning' | 'critical';
}

export interface ProgressBarProps extends ProgressBarDescriptor {}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Creates a determinate progress indicator from the supplied range and display text. */
export function createProgressBar(props: ProgressBarProps): HTMLElement {
  const value = clamp(props.value, props.min, props.max);
  const ratio = props.max === props.min ? 1 : (value - props.min) / (props.max - props.min);
  const progress = document.createElement('div');
  progress.id = props.id;
  progress.className = `ui-progress-bar ui-progress-bar--${props.tone}`;

  const label = document.createElement('span');
  label.className = 'ui-progress-bar__label';
  label.textContent = props.label;

  const track = document.createElement('div');
  track.className = 'ui-progress-bar__track';
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', props.label);
  track.setAttribute('aria-valuemin', String(props.min));
  track.setAttribute('aria-valuemax', String(props.max));
  track.setAttribute('aria-valuenow', String(value));
  track.setAttribute('aria-valuetext', props.valueText);

  const fill = document.createElement('span');
  fill.className = 'ui-progress-bar__fill';
  fill.style.setProperty('--progress-ratio', String(ratio));
  track.append(fill);

  const valueText = document.createElement('span');
  valueText.className = 'ui-progress-bar__value';
  valueText.textContent = props.valueText;
  progress.append(label, track, valueText);
  return progress;
}
