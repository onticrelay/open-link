export type MobileUiDensity = 'compact' | 'normal' | 'roomy';

export interface MobileResponsiveMetrics {
  readonly safeWidth: number;
  readonly safeHeight: number;
  readonly aspectRatio: number;
  readonly density: MobileUiDensity;
  /** Modal content is compact only when its usable inner width is constrained. */
  readonly modalContentDensity: 'compact' | 'normal';
  readonly hudHeight: number;
  readonly toolbarHeight: number;
  readonly gameplayGap: number;
  readonly boardAvailableWidth: number;
  readonly boardAvailableHeight: number;
  readonly dialogMaxWidth: number;
  readonly dialogMaxHeight: number;
  readonly pausePanelWidth: number;
  readonly settingsPanelWidth: number;
  readonly resultPanelWidth: number;
  readonly dialogPaddingX: number;
  readonly dialogPaddingY: number;
  readonly titleFontSize: number;
  readonly bodyFontSize: number;
  readonly buttonFontSize: number;
  readonly buttonHeight: number;
  readonly controlHeight: number;
  readonly verticalGap: number;
  readonly horizontalGap: number;
  readonly startLogoMaxWidth: number;
  readonly startLogoMaxHeight: number;
  readonly startButtonWidth: number;
  readonly startButtonHeight: number;
  readonly startButtonGap: number;
  readonly startButtonVisualHeight: number;
  readonly toolbarVisualHeight: number;
  readonly settingsRowHeight: number;
  readonly settingsLabelWidth: number;
  readonly settingsActionGap: number;
  readonly developerPanelWidth: number;
  readonly developerPanelMaxHeight: number;
  readonly developerFontSize: number;
  readonly developerLineHeight: number;
}

const clamp = (minimum: number, preferred: number, maximum: number): number => Math.min(maximum, Math.max(minimum, preferred));

/** Geometry-driven phone metrics. Values are physical CSS pixels. */
export function mobileResponsiveMetrics(safeWidth: number, safeHeight: number): MobileResponsiveMetrics {
  const portrait = safeHeight >= safeWidth;
  if (portrait) {
    const heightProgress = clamp(0, (safeHeight - 720) / 195, 1);
    const density: MobileUiDensity = safeHeight < 780 || safeWidth < 375 ? 'compact' : safeHeight < 880 ? 'normal' : 'roomy';
    // Result content uses 11% insets on each side. Keep the approved normal
    // presentation until that usable artwork area becomes genuinely narrow.
    const modalContentDensity = safeWidth * .78 <= 300 ? 'compact' : 'normal';
    const hudHeight = Math.round(clamp(72, safeHeight * .105, 88));
    const toolbarHeight = Math.round(clamp(78, safeHeight * .105, 92));
    const gameplayGap = Math.round(clamp(8, safeHeight * .012, 12));
    const edgeAllowance = Math.round(clamp(10, safeWidth * .035, 16));
    const boardAvailableWidth = Math.max(0, safeWidth - edgeAllowance * 2);
    const boardAvailableHeight = Math.max(0, safeHeight - hudHeight - toolbarHeight - gameplayGap * 2);
    const dialogMargin = Math.round(clamp(10, safeWidth * .035, 16));
    const buttonHeight = Math.round(clamp(46, 46 + heightProgress * 2, 48));
    return {
      safeWidth, safeHeight, aspectRatio: safeHeight > 0 ? safeWidth / safeHeight : 0, density, modalContentDensity,
      hudHeight, toolbarHeight, gameplayGap, boardAvailableWidth, boardAvailableHeight,
      dialogMaxWidth: Math.max(0, safeWidth - dialogMargin * 2), dialogMaxHeight: Math.max(0, safeHeight - dialogMargin * 2),
      pausePanelWidth: Math.round(safeWidth * .92), settingsPanelWidth: Math.round(safeWidth * .94), resultPanelWidth: Math.round(safeWidth * .92),
      dialogPaddingX: dialogMargin, dialogPaddingY: dialogMargin,
      titleFontSize: 24, bodyFontSize: 16, buttonFontSize: 16, buttonHeight,
      controlHeight: 48, verticalGap: Math.round(clamp(8, safeHeight * .012, 12)), horizontalGap: Math.round(clamp(8, safeWidth * .025, 12)),
      startLogoMaxWidth: Math.round(safeWidth * .76), startLogoMaxHeight: Math.round(clamp(108, safeHeight * .17, 150)),
      startButtonWidth: Math.round(safeWidth * .72), startButtonHeight: buttonHeight, startButtonGap: 6, startButtonVisualHeight: 38,
      toolbarVisualHeight: Math.round(clamp(62, 62 + heightProgress * 6, 68)),
      settingsRowHeight: 48, settingsLabelWidth: 82, settingsActionGap: 10,
      developerPanelWidth: Math.round(safeWidth * .86), developerPanelMaxHeight: Math.round(safeHeight * .68), developerFontSize: 10, developerLineHeight: 14,
    };
  }
  const heightProgress = clamp(0, (safeHeight - 300) / 160, 1);
  const density: MobileUiDensity = safeHeight < 350 ? 'compact' : safeHeight < 410 ? 'normal' : 'roomy';
  const hudHeight = Math.round(clamp(30, 30 + heightProgress * 6, 36));
  const toolbarHeight = Math.round(clamp(48, 48 + heightProgress * 4, 52));
  const gameplayGap = Math.round(clamp(6, 6 + heightProgress * 4, 10));
  const edgeAllowance = Math.round(clamp(4, safeWidth * .008, 8));
  const boardAvailableWidth = Math.max(0, safeWidth - edgeAllowance * 2);
  const boardAvailableHeight = Math.max(0, safeHeight - hudHeight - toolbarHeight - gameplayGap * 2);
  const dialogMargin = Math.round(clamp(6, 8 + heightProgress * 4, 12));
  const buttonHeight = Math.round(clamp(44, 44 + heightProgress * 6, 50));
  const pausePanelWidth = Math.round(clamp(330, Math.min(safeWidth * .52, safeHeight * 1.15), 430));
  const settingsPanelWidth = Math.round(clamp(450, Math.min(safeWidth * .69, safeHeight * 1.7), 600));
  const resultPanelWidth = Math.round(clamp(340, Math.min(safeWidth * .56, safeHeight * 1.05), 470));
  return {
    safeWidth, safeHeight, aspectRatio: safeHeight > 0 ? safeWidth / safeHeight : 0, density, modalContentDensity: 'normal',
    hudHeight, toolbarHeight, gameplayGap, boardAvailableWidth, boardAvailableHeight,
    dialogMaxWidth: Math.max(0, safeWidth - dialogMargin * 2),
    dialogMaxHeight: Math.max(0, safeHeight - dialogMargin * 2),
    pausePanelWidth, settingsPanelWidth, resultPanelWidth,
    dialogPaddingX: Math.round(clamp(12, 12 + heightProgress * 12, 24)),
    dialogPaddingY: Math.round(clamp(6, 6 + heightProgress * 8, 14)),
    titleFontSize: Math.round(clamp(20, 20 + heightProgress * 7, 27)),
    bodyFontSize: Math.round(clamp(14, 14 + heightProgress * 2, 16)),
    buttonFontSize: Math.round(clamp(14, 14 + heightProgress * 2, 16)),
    buttonHeight,
    controlHeight: Math.round(clamp(44, 44 + heightProgress * 4, 48)),
    verticalGap: Math.round(clamp(3, 3 + heightProgress * 5, 8)),
    horizontalGap: Math.round(clamp(6, safeWidth * .01, 10)),
    startLogoMaxWidth: Math.round(clamp(340, safeWidth * .58, 500)),
    startLogoMaxHeight: Math.round(clamp(104, safeHeight * .4, 160)),
    startButtonWidth: Math.round(clamp(150, safeWidth * .21, 194)),
    startButtonHeight: buttonHeight,
    startButtonGap: Math.round(clamp(1, 1 + heightProgress * 3, 4)),
    startButtonVisualHeight: Math.round(clamp(32, 32 + heightProgress * 4, 36)),
    toolbarVisualHeight: Math.round(clamp(38, 38 + heightProgress * 2, 40)),
    settingsRowHeight: Math.round(clamp(44, 44 + heightProgress * 4, 48)),
    settingsLabelWidth: Math.round(clamp(58, safeWidth * .1, 82)),
    settingsActionGap: Math.round(clamp(6, safeWidth * .012, 12)),
    developerPanelWidth: Math.round(clamp(280, safeWidth * .48, 460)),
    developerPanelMaxHeight: Math.round(clamp(210, safeHeight * .78, 390)),
    developerFontSize: Math.round(clamp(9, 9 + heightProgress * 2, 11)),
    developerLineHeight: Math.round(clamp(12, 12 + heightProgress * 3, 15)),
  };
}

const cssVariables: ReadonlyArray<readonly [keyof MobileResponsiveMetrics, string]> = [
  ['safeWidth', '--mobile-safe-width'], ['safeHeight', '--mobile-safe-height'],
  ['hudHeight', '--mobile-hud-height'], ['toolbarHeight', '--mobile-toolbar-height'],
  ['gameplayGap', '--mobile-gameplay-gap'], ['boardAvailableWidth', '--mobile-board-available-width'],
  ['boardAvailableHeight', '--mobile-board-available-height'], ['dialogMaxWidth', '--mobile-dialog-max-width'],
  ['dialogMaxHeight', '--mobile-dialog-max-height'], ['dialogPaddingX', '--mobile-dialog-padding-x'],
  ['pausePanelWidth', '--mobile-pause-panel-width'], ['settingsPanelWidth', '--mobile-settings-panel-width'],
  ['resultPanelWidth', '--mobile-result-panel-width'],
  ['dialogPaddingY', '--mobile-dialog-padding-y'], ['titleFontSize', '--mobile-title-font-size'],
  ['bodyFontSize', '--mobile-body-font-size'], ['buttonFontSize', '--mobile-button-font-size'],
  ['buttonHeight', '--mobile-button-height'], ['controlHeight', '--mobile-control-height'],
  ['verticalGap', '--mobile-vertical-gap'], ['horizontalGap', '--mobile-horizontal-gap'],
  ['startLogoMaxWidth', '--mobile-start-logo-max-width'], ['startLogoMaxHeight', '--mobile-start-logo-max-height'],
  ['startButtonWidth', '--mobile-start-button-width'], ['startButtonHeight', '--mobile-start-button-height'],
  ['startButtonGap', '--mobile-start-button-gap'], ['startButtonVisualHeight', '--mobile-start-button-visual-height'],
  ['toolbarVisualHeight', '--mobile-toolbar-visual-height'], ['settingsRowHeight', '--mobile-settings-row-height'],
  ['settingsLabelWidth', '--mobile-settings-label-width'], ['settingsActionGap', '--mobile-settings-action-gap'],
  ['developerPanelWidth', '--mobile-developer-panel-width'], ['developerPanelMaxHeight', '--mobile-developer-panel-max-height'],
  ['developerFontSize', '--mobile-developer-font-size'], ['developerLineHeight', '--mobile-developer-line-height'],
];

export function applyMobileResponsiveMetrics(element: HTMLElement, metrics: MobileResponsiveMetrics): void {
  element.dataset.mobileUiDensity = metrics.density;
  element.dataset.modalContentDensity = metrics.modalContentDensity;
  for (const [property, variable] of cssVariables) element.style.setProperty(variable, `${metrics[property]}px`);
}
