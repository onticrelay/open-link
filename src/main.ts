import './styles.css';
import './ui/ambient/ambient-effects.css';
import { canTransition, getTimerProgress, HINT_HIGHLIGHT_MS, initialSessionTransient, initialSettlement, MATCH_PATH_MS, remainingMillisecondsFromDeadline, scoreMatch, secondsFromMilliseconds, settleGame, TIMER_TICK_MS, type Settlement } from './core/game';
import { findAvailableMatch, isBoardCleared } from './core/matches';
import { findConnection } from './core/pathfinding';
import { shuffleRemaining } from './core/shuffle';
import { createSessionTasks } from './core/session-tasks';
import { type StorageLike } from './core/storage';
import { DEFAULT_SETTINGS, readSettings, saveSettings, type GameSettings } from './core/settings-storage';
import { availableResource, bestScoreForStage, completeStage, consumeResource, localDateKey, readProgress, saveProgress, starsForRemaining, type PlayerProgress } from './core/progression-storage';
import type { Board, ConnectionPath, Coordinate, GameStatus, MatchCandidate, PauseReason } from './core/types';
import { resolveBoardLayout, type BoardLayout, type DesktopBoardCandidate } from './ui/board-layout';
import { levelForDeviceProfile, resolveDeviceGameplayProfile, type DeviceGameplayProfile } from './ui/device-gameplay-profile';
import { preloadTileAssets, tileAssetMap, type TileAsset } from './ui/tile-assets';
import { createBoardRuntime, type BoardRuntime } from './ui/board';
import { createUiSnapshot } from './ui/ui-snapshot';
import { createHud } from './ui/hud';
import { createToolbar } from './ui/toolbar';
import { createBackgroundRenderer } from './ui/background-renderer';
import type { ComponentEvent, HudSnapshot, ToolbarSnapshot } from './ui/ui-contracts';
import { AudioManager } from './audio/audio-manager';
import { ParticleEffects } from './ui/particles';
import { getStageDefinition } from './levels/level-config';
import { generateLevelBoard } from './levels/level-generator';
import type { LevelDefinition } from './levels/level-types';
import { DEV_TOOLS } from './config/developer';
import { APPLICATION_IDENTIFIER, BUILD_IDENTIFIER, CACHE_VERIFICATION_TOKEN, cacheVerificationStatus, PHASE_IDENTIFIER } from './config/build-identity';
import { parseDeveloperJump, resetDeveloperProgress as resetStoredDeveloperProgress, setDeveloperProgressStage } from './core/developer-tools';
import { developerPanelMarkup } from './ui/developer-panel';
import { chooseTheme } from './core/themes';
import { allThemes, type Theme, type ThemeId } from './themes';
import { createPauseMenu, createSettingsMenu, createStartMenu } from './ui/menus';
import { createUIButton } from './ui/components/UIButton';
import Assets from './ui/assets';
import { createStartScreenVideoController } from './ui/start-screen-video';
import { adaptiveStageLayout, createVirtualStageController, currentVirtualViewport, presentationStageLayout } from './ui/virtual-stage-layout';
import { createVictoryStars } from './ui/result-stars';
import { resultEvaluation } from './ui/result-evaluation';
import { t, themeDisplayName, type Locale } from './i18n';
import { applyMobileResponsiveMetrics, mobileResponsiveMetrics } from './ui/mobile-responsive-layout';
import { androidWindowMetrics, applyAndroidSafeArea, isAndroidApp, requestAndroidImmersive } from './platform/android-runtime';

interface WebkitDocumentElement extends HTMLElement { webkitRequestFullscreen?: () => Promise<void> | void; }

const app = document.querySelector<HTMLDivElement>('#app')!;
const developerPanel = DEV_TOOLS ? developerPanelMarkup(true) : '';
const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
const hoverQuery = window.matchMedia('(hover: hover)');
function availableStorage(): StorageLike | null { try { return window.localStorage; } catch { return null; } }
const storage = availableStorage();
let settingsState: GameSettings = readSettings(storage, navigator.language);
let status: GameStatus = 'menu';
let pauseReason: PauseReason = null;
let board: Board = [];
let boardLayout: BoardLayout = { rows: 8, columns: 12, mode: 'desktop-wide' };
let deviceProfile: DeviceGameplayProfile;
let selected: Coordinate | null = null;
let hint: MatchCandidate | null = null;
let hintGeneration = 0;
let locked = false;
let score = 0;
let progressState: PlayerProgress = readProgress(storage);
let activeLevel: LevelDefinition | null = null;
let freeHintsLeft = 0;
let freeShufflesLeft = 0;
let remainingSeconds = 0;
let remainingMs = 0;
let deadline = 0;
let newBest = false;
let timerId: number | null = null;
let sessionMessage = '';
let resultStars = 0;
let dailyRewardGranted = false;
let tileAssets: TileAsset[] = [];
let assetsById: ReadonlyMap<string, TileAsset> = new Map();
let activeTheme: Theme | null = null;
let previousThemeId: ThemeId | null = null;
let loadGeneration = 0;
let settlement: Settlement = initialSettlement(0);
let displayedPath: ConnectionPath | null = null;
const sessionTasks = createSessionTasks();
const audioManager = new AudioManager();
const musicPlayer = audioManager.music;
let effects: ParticleEffects | null = null;
let pauseReturnFocus: HTMLElement | null = null;
let settingsOpen = false;

function applyAndroidPortraitPresentation(safeHeight: number, layout: BoardLayout): void {
  const portrait = isAndroidApp() && layout.mode === 'mobile-portrait';
  const constrained = portrait && layout.rows === 9;
  app.toggleAttribute('data-android-compact-height', constrained);
  if (!portrait) {
    delete app.dataset.androidPortraitCanvas;
    delete app.dataset.androidPortraitHeight;
    return;
  }
  app.dataset.androidPortraitCanvas = constrained ? 'constrained' : 'tall';
  // The roomy tier is based on the live safe stage. It is intentionally not a
  // device-class rule: it only permits a modest HUD lift where that height exists.
  app.dataset.androidPortraitHeight = safeHeight >= 900 ? 'roomy' : 'standard';
}
audioManager.preload();
audioManager.prepare();

app.innerHTML = `
  <main class="app-shell">
   <div class="physical-background-layer" data-testid="physical-background-layer"><div data-testid="start-background-root"></div><div data-testid="world-background-root"></div></div>
   <div class="game-scale-wrapper" data-testid="game-scale-wrapper"><div class="virtual-game-stage" data-testid="virtual-game-stage">
    <div data-testid="start-menu-root"></div>
    <section class="game screen" data-testid="game-screen" hidden>
      <div class="game-presentation" data-testid="game-presentation"><div data-testid="hud-root"></div><section class="game-stage" data-testid="game-stage"><div class="board-shell board-wrap" data-testid="board-shell"></div></section><div data-testid="toolbar-root"></div></div>
    </section>
    <section class="loading-overlay overlay" data-testid="loading-overlay" hidden><div><img class="ui-brand-logo ui-loading__logo" src="${Assets.branding.openLinkLogo}" alt="Open-Link"><p class="loading-progress" data-testid="loading-progress">0%</p></div></section>
    <section class="state-overlay overlay" data-testid="status-overlay" hidden><div data-testid="pause-menu-root"></div><div data-testid="settings-menu-root" hidden></div><div class="result-dialog" role="dialog" aria-modal="true" aria-labelledby="status-dialog-title" tabindex="-1"><img class="result-dialog__panel" alt="" aria-hidden="true"><div class="result-dialog__painted-interior" data-testid="result-painted-interior" aria-hidden="true"></div><div class="result-dialog__banner"><p class="result-label"></p><h2 class="result-banner-title" id="status-dialog-title" data-testid="result-banner-title"></h2></div><div class="result-dialog__content"><h2 class="result-title" aria-hidden="true"></h2><p class="result-subtitle"></p><p class="result-score"></p><div class="result-failure-illustration" data-testid="failure-hourglass-zone" aria-hidden="true"><img class="result-failure-hourglass" data-testid="failure-hourglass" src="${Assets.result.failureHourglass}" srcset="${Assets.result.failureHourglassSrcSet}" sizes="(max-width: 390px) 96px, 128px" alt=""></div><div class="result-stars" data-testid="result-stars" aria-label=""></div><p class="result-evaluation" data-testid="result-evaluation"></p><p class="reward-message" data-testid="reward-message"></p><p class="new-best" hidden></p><div class="result-dialog__actions" data-testid="result-dialog-actions"></div></div></div></section>
    ${developerPanel}
   </div></div>
  </main>`;

const appShell = app.querySelector<HTMLElement>('.app-shell')!;
const startBackgroundRoot = app.querySelector<HTMLElement>('[data-testid="start-background-root"]')!;
const startMenuRoot = app.querySelector<HTMLElement>('[data-testid="start-menu-root"]')!;
const game = app.querySelector<HTMLElement>('.game')!;
const gamePresentation = app.querySelector<HTMLElement>('.game-presentation')!;
const gameStage = app.querySelector<HTMLElement>('.game-stage')!;
const boardShell = app.querySelector<HTMLElement>('.board-shell')!;
const loadingOverlay = app.querySelector<HTMLElement>('.loading-overlay')!;
const stateOverlay = app.querySelector<HTMLElement>('.state-overlay')!;
const pauseMenuRoot = app.querySelector<HTMLElement>('[data-testid="pause-menu-root"]')!;
const settingsMenuRoot = app.querySelector<HTMLElement>('[data-testid="settings-menu-root"]')!;
const resultActions = app.querySelector<HTMLElement>('[data-testid="result-dialog-actions"]')!;
let pauseMenuActions: HTMLElement;
const statusDialog = stateOverlay.querySelector<HTMLElement>('.result-dialog')!;
const hudRoot = app.querySelector<HTMLElement>('[data-testid="hud-root"]')!;
const toolbarRoot = app.querySelector<HTMLElement>('[data-testid="toolbar-root"]')!;
const backgroundRoot = app.querySelector<HTMLElement>('[data-testid="world-background-root"]')!;
const backgroundRenderer = createBackgroundRenderer();
backgroundRoot.append(backgroundRenderer.element);
effects = new ParticleEffects(boardShell);
const boardRuntime: BoardRuntime = createBoardRuntime({
  id: 'game-board', grid: [], selected: null, hint: null, path: null,
  inputEnabled: false, animation: { phase: 'idle' }, onEvent: handleBoardEvent,
});
boardShell.append(boardRuntime.element);
const boardElement = boardRuntime.boardElement;
let menu: HTMLElement;
let pausePanel: HTMLElement;
let settingsPanel: HTMLElement;
let startScreenVideo: ReturnType<typeof createStartScreenVideoController> | undefined;
let startScreenPortraitStandardVideo: ReturnType<typeof createStartScreenVideoController> | undefined;
let startScreenPortraitTallVideo: ReturnType<typeof createStartScreenVideoController> | undefined;
let virtualStage: ReturnType<typeof createVirtualStageController> | undefined;

const currentLocale = (): Locale => settingsState.language;

let keyboardNavigation = false;
let preserveRestoredPauseFocus = false;

function clearPointerButtonFocus(): void {
  if (keyboardNavigation || status === 'paused') return;
  if (preserveRestoredPauseFocus) return;
  const active = document.activeElement;
  if (active instanceof HTMLButtonElement && app.contains(active)) active.blur();
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab') keyboardNavigation = true;
  if (status !== 'paused') return;
  if (event.key === 'Escape') { event.preventDefault(); if (settingsOpen) closeSettings(); else resumeGame(); return; }
  if (event.key !== 'Tab') return;
  const controls = [...stateOverlay.querySelectorAll<HTMLButtonElement>('button')].filter((control) => !control.closest('[hidden]') && !control.hidden && !control.disabled);
  if (!controls.length) return;
  const current = document.activeElement;
  const index = controls.indexOf(current as HTMLButtonElement);
  if (event.shiftKey && (index <= 0 || current === statusDialog)) { event.preventDefault(); controls.at(-1)?.focus(); }
  else if (!event.shiftKey && index === controls.length - 1) { event.preventDefault(); controls[0]?.focus(); }
}, { capture: true });
document.addEventListener('pointerdown', () => {
  keyboardNavigation = false;
  queueMicrotask(clearPointerButtonFocus);
}, { capture: true });
document.addEventListener('pointerup', () => {
  requestAnimationFrame(clearPointerButtonFocus);
}, { capture: true });
document.addEventListener('click', () => {
  requestAnimationFrame(clearPointerButtonFocus);
}, { capture: true });

const key = ({ row, col }: Coordinate): string => `${row}-${col}`;

function toolbarSnapshot(): ToolbarSnapshot {
  return {
    pause: { id: 'toolbar.pause', icon: 'pause', label: t(currentLocale(), 'toolbar.pause'), variant: 'tertiary', disabled: status !== 'playing', intent: { type: 'pause' } },
    shuffle: { id: 'toolbar.shuffle', icon: 'shuffle', label: t(currentLocale(), 'toolbar.shuffle'), variant: 'secondary', badge: `${availableResource(progressState, { free: freeShufflesLeft }, 'shuffle')}`, disabled: status !== 'playing' || availableResource(progressState, { free: freeShufflesLeft }, 'shuffle') === 0, intent: { type: 'shuffle-requested' } },
    hint: { id: 'toolbar.hint', icon: 'hint', label: t(currentLocale(), 'toolbar.hint'), variant: 'primary', badge: `${availableResource(progressState, { free: freeHintsLeft }, 'hint')}`, disabled: status !== 'playing' || availableResource(progressState, { free: freeHintsLeft }, 'hint') === 0, intent: { type: 'hint-requested' } },
  };
}

function renderToolbar(): void {
  toolbarRoot.replaceChildren(createToolbar({ ...toolbarSnapshot(), ariaLabel: t(currentLocale(), 'toolbar.actions'), onEvent: handleToolbarEvent }));
}

function hudSnapshot(): HudSnapshot {
  const stage = activeLevel?.id ?? progressState.currentStage;
  const duration = activeLevel?.durationSeconds ?? 1;
  const timerRatio = getTimerProgress(remainingSeconds, duration);
  const theme = activeTheme
    ? { themeId: activeTheme.id, label: themeDisplayName(currentLocale(), activeTheme.id), icon: activeTheme.icon, accentToken: '--color-theme-accent' as const }
    : { themeId: 'none', label: '—', icon: '—', accentToken: '--color-wood-dark' as const };

  return {
    logo: { label: 'Open-Link', avatar: { id: 'open-link-logo', url: '', alt: '' }, subtitle: t(currentLocale(), 'hud.cozyPuzzle') },
    theme,
    progress: {
      id: 'hud.timer', value: remainingSeconds, min: 0, max: duration,
      label: t(currentLocale(), 'hud.stage', { stage }), valueText: `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`,
      tone: remainingSeconds <= 20 ? 'critical' : remainingSeconds <= 60 ? 'warning' : 'progress',
    },
    timeLabel: t(currentLocale(), 'hud.time'),
    metrics: [
      { label: t(currentLocale(), 'hud.score'), value: String(score) },
      { label: t(currentLocale(), 'hud.best'), value: String(activeLevel ? bestScoreForStage(progressState, activeLevel.id) : 0), tone: 'positive' },
    ],
    settings: { id: 'hud.settings', icon: 'settings', label: t(currentLocale(), 'menu.settings'), variant: 'settings', disabled: true, intent: { type: 'settings-requested' } },
  };
}

function handleHudEvent(_event: ComponentEvent): void {
  // Settings has no runtime feature in the current timer-driven product.
}

function renderHud(): void {
  if (activeTheme && 'accentColor' in activeTheme && activeTheme.accentColor) game.style.setProperty('--color-theme-accent', activeTheme.accentColor);
  else game.style.removeProperty('--color-theme-accent');

  const hud = createHud({ ...hudSnapshot(), onEvent: handleHudEvent });
  hud.dataset.testid = 'game-hud';
  hud.querySelector<HTMLElement>('.ui-progress-bar')!.dataset.testid = 'timer-panel';
  hud.querySelector<HTMLElement>('.ui-progress-bar__label')!.dataset.testid = 'stage-number';
  hud.querySelector<HTMLElement>('.ui-progress-bar__value')!.dataset.testid = 'timer';
  hud.querySelector<HTMLElement>('.ui-progress-bar__track')!.dataset.testid = 'timer-progress';
  const metricValues = hud.querySelectorAll<HTMLElement>('.ui-hud__metric dd');
  metricValues[0]!.dataset.testid = 'score';
  metricValues[1]!.dataset.testid = 'best-score';
  hudRoot.replaceChildren(hud);
}

function handleToolbarEvent(event: ComponentEvent): void {
  switch (event.intent.type) {
    case 'pause': pauseGame('user'); break;
    case 'shuffle-requested': useShuffle(); break;
    case 'hint-requested': useHint(); break;
  }
}

function setStatus(next: GameStatus): void {
  if (status !== next && !canTransition(status, next)) return;
  if (status === 'playing' && next !== 'playing') pauseTimer();
  status = next;
  if (status === 'menu') { startScreenVideo?.activate(); startScreenPortraitStandardVideo?.activate(); startScreenPortraitTallVideo?.activate(); } else { startScreenVideo?.deactivate(); startScreenPortraitStandardVideo?.deactivate(); startScreenPortraitTallVideo?.deactivate(); }
  renderChrome();
  if (board.length > 0) renderBoard();
}

function updateStats(): void {
  renderHud();
  renderToolbar();
}

/** Updates the time-only portion of the HUD without replacing interactive controls. */
function updateTimerDisplay(): void {
  const progress = hudRoot.querySelector<HTMLElement>('.ui-progress-bar');
  const track = progress?.querySelector<HTMLElement>('.ui-progress-bar__track');
  const value = progress?.querySelector<HTMLElement>('.ui-progress-bar__value');
  const phoneValue = hudRoot.querySelector<HTMLElement>('.ui-hud__phone-time-value');
  const fill = progress?.querySelector<HTMLElement>('.ui-progress-bar__fill');
  if (!progress || !track || !value || !fill || !activeLevel) return;

  const duration = activeLevel.durationSeconds;
  const ratio = getTimerProgress(remainingSeconds, duration);
  const tone = remainingSeconds <= 20 ? 'critical' : remainingSeconds <= 60 ? 'warning' : 'progress';
  const valueText = `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`;
  progress.className = `ui-progress-bar ui-progress-bar--${tone}`;
  track.setAttribute('aria-valuenow', String(remainingSeconds));
  track.setAttribute('aria-valuetext', valueText);
  value.textContent = valueText;
  if (phoneValue) phoneValue.textContent = valueText;
  fill.style.setProperty('--progress-ratio', String(ratio));
}

function renderChrome(): void {
  boardElement.setAttribute('aria-label', t(currentLocale(), 'board.label'));
  menu.hidden = status !== 'menu';
  startBackgroundRoot.hidden = status !== 'menu';
  backgroundRoot.hidden = status === 'menu';
  game.hidden = status === 'menu';
  loadingOverlay.hidden = status !== 'loading';
  stateOverlay.hidden = !['paused', 'won', 'lost'].includes(status) && !settingsOpen;
  app.className = `status-${status}`;
  const title = app.querySelector<HTMLElement>('.result-title')!;
  const bannerTitle = app.querySelector<HTMLElement>('.result-banner-title')!;
  const label = app.querySelector<HTMLElement>('.result-label')!;
  const resultScore = app.querySelector<HTMLElement>('.result-score')!;
  const resultSubtitle = app.querySelector<HTMLElement>('.result-subtitle')!;
  const resultPanel = app.querySelector<HTMLImageElement>('.result-dialog__panel')!;
  const resultStarsElement = app.querySelector<HTMLElement>('.result-stars')!;
  const newBestElement = app.querySelector<HTMLElement>('.new-best')!;
  if (status === 'paused') { label.textContent = t(currentLocale(), 'result.paused'); title.textContent = t(currentLocale(), 'pause.title'); resultScore.textContent = sessionMessage || t(currentLocale(), 'result.timerStopped'); }
  if (status === 'won') { label.textContent = t(currentLocale(), 'result.stageCleared'); title.textContent = t(currentLocale(), 'result.stageComplete', { stage: activeLevel?.id ?? '' }); resultSubtitle.textContent = ''; resultScore.textContent = t(currentLocale(), 'result.scoreTime', { score, seconds: remainingSeconds }); resultPanel.src = Assets.panels.victory; }
  if (status === 'lost') { label.textContent = t(currentLocale(), 'result.timesUp'); title.textContent = t(currentLocale(), 'result.timesUp'); resultSubtitle.textContent = t(currentLocale(), 'result.tryAgain'); resultScore.textContent = t(currentLocale(), 'result.score', { score }); resultPanel.src = Assets.panels.failure; }
  bannerTitle.textContent = status === 'won' ? t(currentLocale(), 'result.victory') : title.textContent;
  pauseMenuRoot.hidden = status !== 'paused' || settingsOpen;
  settingsMenuRoot.hidden = !settingsOpen;
  statusDialog.hidden = status === 'paused' || settingsOpen;
  pauseMenuActions.hidden = status !== 'paused' || settingsOpen;
  const nextLevelButton = app.querySelector<HTMLButtonElement>('[data-testid="next-level-button"]')!;
  nextLevelButton.hidden = !['won', 'lost'].includes(status);
  const nextLevelLabel = nextLevelButton.querySelector<HTMLElement>('.ol-button__label');
  if (nextLevelLabel) nextLevelLabel.textContent = status === 'lost' ? t(currentLocale(), 'result.retry') : t(currentLocale(), 'result.nextStage');
  app.querySelector<HTMLButtonElement>('[data-testid="menu-return-button"]')!.hidden = !['won', 'lost'].includes(status);
  resultStarsElement.replaceChildren();
  resultStarsElement.setAttribute('aria-label', status === 'won' ? t(currentLocale(), 'result.stars', { count: resultStars }) : '');
  if (status === 'won') resultStarsElement.append(createVictoryStars(resultStars));
  app.querySelector<HTMLElement>('.result-evaluation')!.textContent = status === 'won' ? resultEvaluation(resultStars, currentLocale()) : '';
  app.querySelector<HTMLElement>('.reward-message')!.textContent = status === 'won' && dailyRewardGranted ? t(currentLocale(), 'result.dailyReward') : '';
  newBestElement.textContent = t(currentLocale(), 'result.newBest');
  newBestElement.hidden = !newBest || status !== 'won';
  updateStats();
  if (DEV_TOOLS) updateDeveloperPanel();
}

function handleBoardEvent(event: ComponentEvent): void {
  if (event.intent.type === 'select-tile') choose(event.intent.coordinate);
}

function renderBoard(): void {
  game.dataset.layout = boardLayout.mode;
  const snapshot = createUiSnapshot({
    status, board, selected, hint, path: displayedPath, inputEnabled: status === 'playing' && !locked,
    boardAnimation: { phase: locked ? 'matching' : 'idle' }, hud: hudSnapshot(), toolbar: toolbarSnapshot(),
    assetForTile: (tileId) => {
      const asset = assetsById.get(tileId);
      return { id: tileId, url: asset?.loaded ? asset.url : '', alt: '' };
    },
    tileAccessibleName: (tileId, row, col) => t(currentLocale(), 'board.tile', { tile: tileId, row: row + 1, column: col + 1 }),
  });
  boardRuntime.update({ ...snapshot.board, onEvent: handleBoardEvent });
}

function pixelValue(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function updateBoardStageLayout(): void {
  const rows = board.length;
  const columns = board[0]?.length ?? 0;
  if (!rows || !columns || game.hidden) return;
  const stageRect = { width: gameStage.clientWidth, height: gameStage.clientHeight };
  const stageStyle = getComputedStyle(gameStage);
  const shellStyle = getComputedStyle(boardShell);
  const boardStyle = getComputedStyle(boardElement);
  const stageWidth = Math.max(1, stageRect.width - pixelValue(stageStyle.paddingLeft) - pixelValue(stageStyle.paddingRight));
  const stageHeight = Math.max(1, stageRect.height - pixelValue(stageStyle.paddingTop) - pixelValue(stageStyle.paddingBottom));
  const shellGutterX = pixelValue(shellStyle.paddingLeft) + pixelValue(shellStyle.paddingRight);
  const shellGutterY = pixelValue(shellStyle.paddingTop) + pixelValue(shellStyle.paddingBottom);
  const columnGap = pixelValue(boardStyle.columnGap);
  const rowGap = pixelValue(boardStyle.rowGap);
  const configuredMaxTileSize = pixelValue(getComputedStyle(game).getPropertyValue('--tile-size-max')) || 108;
  const responsiveBoardWidth = pixelValue(getComputedStyle(app).getPropertyValue('--mobile-board-available-width'));
  const androidPortraitCandidateC = isAndroidApp() && deviceProfile.id === 'mobile' && boardLayout.mode === 'mobile-portrait';
  const boardRegionWidth = androidPortraitCandidateC
    ? stageWidth
    : deviceProfile.id === 'mobile'
    ? Math.min(stageWidth, responsiveBoardWidth || stageWidth)
    : stageWidth - shellGutterX;
  const widthLimitedTile = (boardRegionWidth - columnGap * (columns - 1)) / columns;
  const heightLimitedTile = (stageHeight - shellGutterY - rowGap * (rows - 1)) / rows;
  // Candidate C uses its full stage content width. The stage's existing padding
  // remains the responsive edge reserve, independent from the compact HUD.
  const maxTileSize = androidPortraitCandidateC
    ? widthLimitedTile
    : configuredMaxTileSize;
  const tileSize = Math.min(maxTileSize, widthLimitedTile, heightLimitedTile);
  const stableTileSize = Math.max(1, Math.floor((Number.isFinite(tileSize) ? tileSize : 1) * 100) / 100);
  const boardWidth = stableTileSize * columns + columnGap * (columns - 1);
  const boardHeight = stableTileSize * rows + rowGap * (rows - 1);
  game.style.setProperty('--tile-size', `${stableTileSize}px`);
  boardElement.style.width = `${boardWidth}px`;
  boardElement.style.height = `${boardHeight}px`;
}

function setHintVisual(next: MatchCandidate | null): void {
  hint = next;
  hintGeneration += 1;
  renderBoard();
}

function clearHintVisual(): void {
  setHintVisual(null);
}

function clearPath(): void { displayedPath = null; renderBoard(); }

function clearTimerInterval(): void {
  if (timerId !== null) { window.clearInterval(timerId); timerId = null; }
}

function startTimer(): void {
  clearTimerInterval();
  if (status !== 'playing' || remainingMs <= 0) return;
  deadline = Date.now() + remainingMs;
  timerId = window.setInterval(() => {
    if (status !== 'playing') { clearTimerInterval(); return; }
    remainingMs = remainingMillisecondsFromDeadline(deadline, Date.now());
    remainingSeconds = secondsFromMilliseconds(remainingMs); updateTimerDisplay();
    if (remainingMs === 0) { clearTimerInterval(); deadline = 0; finish('lost'); }
  }, TIMER_TICK_MS);
}

function pauseTimer(): void {
  if (deadline > 0) remainingMs = remainingMillisecondsFromDeadline(deadline, Date.now());
  remainingSeconds = secondsFromMilliseconds(remainingMs);
  clearTimerInterval(); deadline = 0;
}

function stopTimer(): void {
  clearTimerInterval(); deadline = 0;
}

function resetTimer(): void {
  const duration = activeLevel?.durationSeconds ?? 0; stopTimer(); remainingMs = duration * 1000; remainingSeconds = duration;
}

function ensurePlayable(): boolean {
  if (isBoardCleared(board) || findAvailableMatch(board)) return true;
  const result = shuffleRemaining(board);
  if (result.ok) { board = result.board; sessionMessage = ''; return true; }
  return false;
}

function isCurrentSession(generation: number): boolean {
  return generation === loadGeneration && activeLevel !== null;
}

function scheduleSessionTask(callback: () => void, delay: number): void {
  const generation = loadGeneration;
  sessionTasks.schedule(() => {
    if (isCurrentSession(generation)) callback();
  }, delay);
}

function initializeGameSession(generation: number): boolean {
  if (!activeLevel || !activeTheme || !isCurrentSession(generation) || status !== 'loading') return false;
  const transient = initialSessionTransient();
  resetTimer();
  const viewport = currentVirtualViewport(appShell);
  const safeLayout = adaptiveStageLayout(viewport);
  const requestedDesktopCandidate = DEV_TOOLS ? new URLSearchParams(location.search).get('desktop-grid') : null;
  const desktopBoardCandidate: DesktopBoardCandidate | undefined = requestedDesktopCandidate === '8x14' || requestedDesktopCandidate === '8x15' ? requestedDesktopCandidate : undefined;
  const environment = { viewportWidth: safeLayout.safeWidth, viewportHeight: safeLayout.safeHeight, coarsePointer: coarsePointerQuery.matches, hoverCapable: hoverQuery.matches, runtime: isAndroidApp() ? 'android-app' as const : 'browser' as const, desktopBoardCandidate };
  deviceProfile = resolveDeviceGameplayProfile(environment);
  app.dataset.deviceProfile = deviceProfile.id;
  if (deviceProfile.id === 'mobile') applyMobileResponsiveMetrics(app, mobileResponsiveMetrics(environment.viewportWidth, environment.viewportHeight));
  boardLayout = resolveBoardLayout(environment);
  applyAndroidPortraitPresentation(safeLayout.safeHeight, boardLayout);
  activeLevel = levelForDeviceProfile(activeLevel, deviceProfile);
  board = generateLevelBoard(activeLevel, tileAssets.map(({ id }) => id), boardLayout.rows, boardLayout.columns, Math.random, boardLayout.mode === 'mobile-landscape' ? 'mobile-wide' : 'standard'); selected = transient.selected; hint = transient.hint; locked = transient.locked; pauseReason = transient.pauseReason; score = 0; freeHintsLeft = activeLevel.freeHints; freeShufflesLeft = activeLevel.freeShuffles; newBest = false; resultStars = 0; dailyRewardGranted = false; sessionMessage = '';
  settlement = initialSettlement(bestScoreForStage(progressState, activeLevel.id));
  if (!ensurePlayable()) throw new Error('Unable to construct a playable board');
  renderBoard();
  if (!isCurrentSession(generation)) return false;
  setStatus('playing'); updateBoardStageLayout(); startTimer();
  return true;
}

async function startMusicForSession(generation: number): Promise<void> {
  if (!isCurrentSession(generation) || status !== 'playing') return;
  try {
    await musicPlayer.preloadMusic();
    if (!isCurrentSession(generation) || status !== 'playing') return;
    await musicPlayer.playGameplay();
  } catch (error) {
    // Music is optional, but its failure must never leave an unhandled rejection.
    console.error('Unable to start background music', error);
  }
}

function clearSessionState({ preserveBoard = false }: { preserveBoard?: boolean } = {}): void {
  sessionTasks.clear(); effects?.clear(); stopTimer();
  hintGeneration += 1; selected = null; hint = null; locked = false; displayedPath = null;
  if (!preserveBoard) { board = []; boardRuntime.clear(); }
  pauseReason = null; sessionMessage = '';
}

async function startStage(stageNumber: number): Promise<void> {
  const generation = ++loadGeneration;
  // Keep the current board mounted while assets for the next session load. Clearing it
  // first would leave a visible, empty stage whenever preload is delayed or interrupted.
  clearSessionState({ preserveBoard: board.length > 0 });
  activeTheme = chooseTheme(allThemes, previousThemeId);
  previousThemeId = activeTheme.id;
  backgroundRenderer.update('background' in activeTheme ? activeTheme.background : undefined);
  activeLevel = getStageDefinition(stageNumber, progressState.currentStageSeed);
  setStatus('loading');
  const progress = app.querySelector<HTMLElement>('.loading-progress')!;
  progress.textContent = '0%';
  try {
    const theme = activeTheme;
    const assetsPromise = preloadTileAssets(theme, (complete, total) => {
      if (isCurrentSession(generation)) progress.textContent = `${Math.round(complete / total * 100)}%`;
    });
    const assets = await assetsPromise;
    if (!isCurrentSession(generation)) return;
    tileAssets = assets; assetsById = tileAssetMap(assets);
    if (!initializeGameSession(generation)) return;
    void startMusicForSession(generation);
  } catch (error) {
    if (!isCurrentSession(generation)) return;
    console.error('Unable to start stage', error);
    loadGeneration += 1;
    clearSessionState(); activeLevel = null;
    setStatus('menu');
    void musicPlayer.playMenu();
  }
}

function finish(result: 'won' | 'lost'): void {
  if (settlement.finished) return;
  stopTimer(); sessionTasks.clear(); effects?.clear(); clearHintVisual(); clearPath(); pauseReason = null; locked = true;
  settlement = settleGame(settlement, result, remainingSeconds);
  score = settlement.score; newBest = settlement.newBest;
  if (result === 'won' && activeLevel) {
    resultStars = starsForRemaining(remainingSeconds, activeLevel.starThresholds);
    const completion = completeStage(progressState, activeLevel.id, score, localDateKey()); progressState = completion.progress; dailyRewardGranted = completion.dailyRewardGranted; saveProgress(storage, progressState);
  }
  setStatus(result);
  musicPlayer.stopForResult();
  if (result === 'won') effects?.playWin(boardElement);
  audioManager.play(result === 'won' ? 'win' : 'lose');
}

function pauseGame(reason: Exclude<PauseReason, null>): void {
  if (status !== 'playing') return;
  pauseReturnFocus = reason === 'user'
    ? toolbarRoot.querySelector<HTMLElement>('[data-testid="pause-button"]')
    : document.activeElement instanceof HTMLElement ? document.activeElement : null;
  sessionTasks.clear(); effects?.clear(); clearPath(); selected = null; clearHintVisual(); locked = false; pauseReason = reason; setStatus('paused'); renderBoard();
  if (reason === 'user') audioManager.play('pause');
  musicPlayer.pauseMusic();
  queueMicrotask(() => pausePanel.focus());
}

function resumeGame(): void {
  if (status !== 'paused') return;
  settingsOpen = false; pauseReason = null; sessionMessage = ''; setStatus('playing'); startTimer(); musicPlayer.resumeMusic(); audioManager.play('resume');
  const returnFocusId = pauseReturnFocus?.dataset.testid;
  pauseReturnFocus = null;
  preserveRestoredPauseFocus = true;
  queueMicrotask(() => toolbarRoot.querySelector<HTMLElement>(`[data-testid="${returnFocusId ?? 'pause-button'}"]`)?.focus());
  window.setTimeout(() => { preserveRestoredPauseFocus = false; }, 0);
}

function choose(coordinate: Coordinate): void {
  if (status !== 'playing' || locked || !board[coordinate.row]?.[coordinate.col]) return;
  if (selected && key(selected) === key(coordinate)) { selected = null; renderBoard(); return; }
  if (!selected) { selected = coordinate; renderBoard(); audioManager.play('select'); return; }
  const first = selected; selected = null;
  const path = findConnection(board, first, coordinate);
  if (!path) {
    renderBoard();
    boardRuntime.flashInvalid([first, coordinate]); audioManager.play('wrong');
    return;
  }
  locked = true; clearHintVisual(); renderBoard();
  const matchedTiles = [first, coordinate].map((item) => boardElement.querySelector<HTMLElement>(`[data-row="${item.row}"][data-col="${item.col}"]`)).filter((tile): tile is HTMLElement => Boolean(tile));
  effects?.spawnMatch(matchedTiles); displayedPath = path; renderBoard();
  scheduleSessionTask(() => {
    board[first.row]![first.col] = null; board[coordinate.row]![coordinate.col] = null; score = scoreMatch(score); clearPath(); locked = false; audioManager.play('match');
    if (isBoardCleared(board)) { renderBoard(); finish('won'); return; }
    if (!ensurePlayable()) { sessionMessage = ''; pauseGame('user'); }
    renderBoard(); updateStats();
  }, MATCH_PATH_MS);
}

async function requestImmersiveMode(): Promise<void> {
  try {
    if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else await (document.documentElement as WebkitDocumentElement).webkitRequestFullscreen?.();
  } catch { /* Fullscreen is optional. */ }
}

function returnToMenu(): void {
  settingsOpen = false; loadGeneration += 1;
  clearSessionState();
  activeLevel = null;
  backgroundRenderer.update(undefined);
  setStatus('menu');
  void musicPlayer.playMenu();
}

function startCurrentStageFromMenu(): void {
  void musicPlayer.preloadMusic();
  void requestImmersiveMode();
  void startStage(progressState.currentStage);
}

function useHint(): void {
  if (status !== 'playing') return;
  const match = findAvailableMatch(board);
  if (!match) return;
  const used = consumeResource(progressState, { free: freeHintsLeft }, 'hint');
  if (!used.ok) return;
  progressState = used.progress;
  freeHintsLeft = used.allowance.free;
  saveProgress(storage, progressState);
  setHintVisual(match);
  updateStats();
  audioManager.play('hint');
  const generation = hintGeneration;
  scheduleSessionTask(() => { if (generation === hintGeneration) clearHintVisual(); }, HINT_HIGHLIGHT_MS);
}

function useShuffle(): void {
  if (status !== 'playing' || availableResource(progressState, { free: freeShufflesLeft }, 'shuffle') === 0) return;
  const result = shuffleRemaining(board);
  selected = null;
  effects?.clear();
  clearHintVisual();
  if (!result.ok) { sessionMessage = ''; pauseGame('user'); return; }
  const used = consumeResource(progressState, { free: freeShufflesLeft }, 'shuffle');
  if (!used.ok) return;
  progressState = used.progress;
  freeShufflesLeft = used.allowance.free;
  saveProgress(storage, progressState);
  board = result.board;
  renderBoard();
  updateStats();
  audioManager.play('shuffle');
}

const opaqueHorizontalInsets = new Map<string, { left: number; right: number }>();

function imageOpaqueHorizontalInsets(image: HTMLImageElement): { left: number; right: number } | null {
  const cached = opaqueHorizontalInsets.get(image.currentSrc || image.src); if (cached) return cached;
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) return null;
  try {
    const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently: true }); if (!context) return null;
    context.drawImage(image, 0, 0); const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let minX = canvas.width; let maxX = -1;
    for (let y = 0; y < canvas.height; y += 1) for (let x = 0; x < canvas.width; x += 1) if (pixels[(y * canvas.width + x) * 4 + 3]! > 8) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    if (maxX < minX) return null;
    const insets = { left: minX / canvas.width, right: (maxX + 1) / canvas.width }; opaqueHorizontalInsets.set(image.currentSrc || image.src, insets); return insets;
  } catch { return null; }
}

function visibleSpriteCoverage(): number | null {
  const safe = app.querySelector<HTMLElement>('.virtual-game-stage')?.getBoundingClientRect();
  const images = [...boardElement.querySelectorAll<HTMLImageElement>('.tile:not(.removed):not(.removing) img')];
  if (!safe?.width || !images.length) return null;
  let left = Number.POSITIVE_INFINITY; let right = Number.NEGATIVE_INFINITY;
  for (const image of images) {
    const rect = image.getBoundingClientRect(); const opaque = imageOpaqueHorizontalInsets(image);
    if (!opaque) continue;
    left = Math.min(left, rect.left + rect.width * opaque.left); right = Math.max(right, rect.left + rect.width * opaque.right);
  }
  return Number.isFinite(left) && Number.isFinite(right) ? (right - left) / safe.width * 100 : null;
}

function updateDeveloperPanel(): void {
  const panel = app.querySelector<HTMLElement>('[data-testid="developer-panel"]');
  if (!panel) return;
  const persistedProgress = readProgress(storage);
  const storedLevel = getStageDefinition(persistedProgress.currentStage, persistedProgress.currentStageSeed);
  const level = activeLevel ?? levelForDeviceProfile(storedLevel, deviceProfile);
  const activeTiles = board.flat().filter((tile): tile is string => Boolean(tile));
  panel.querySelector<HTMLElement>('[data-testid="developer-stage"]')!.textContent = `Stage ${persistedProgress.currentStage}`;
  const viewport = currentVirtualViewport(appShell);
  const layout = presentationStageLayout(viewport, deviceProfile.id === 'mobile' ? 'mobile-fullscreen' : deviceProfile.id === 'desktop' ? 'desktop-fill' : 'adaptive-virtual');
  const tile = boardElement.querySelector<HTMLElement>('.tile');
  const stageScale = getComputedStyle(appShell).getPropertyValue('--virtual-stage-scale').trim() || '1';
  const numericStageScale = Number.parseFloat(stageScale) || 1;
  const boardVisualRect = boardElement.getBoundingClientRect();
  const tileVisualRect = tile?.getBoundingClientRect();
  const visibleCoverage = visibleSpriteCoverage();
  const entryAssets = [...document.querySelectorAll<HTMLScriptElement>('script[src]'), ...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')].map((element) => new URL(element instanceof HTMLScriptElement ? element.src : element.href, location.href).pathname.split('/').at(-1)).filter(Boolean).join(' | ') || 'inline/dev';
  const profileLabel = deviceProfile.id === 'mobile' ? 'mobile-wide' : `${deviceProfile.id}/${deviceProfile.boardDensity}`;
  const mobileMetrics = deviceProfile.id === 'mobile' ? mobileResponsiveMetrics(layout.safeWidth, layout.safeHeight) : null;
  const responsiveDetails = mobileMetrics ? `\nUI density: ${mobileMetrics.density}\nHUD height: ${mobileMetrics.hudHeight}px\nToolbar height: ${mobileMetrics.toolbarHeight}px\nBoard available: ${Math.round(mobileMetrics.boardAvailableWidth)}×${Math.round(mobileMetrics.boardAvailableHeight)}px\nDialog max: ${Math.round(mobileMetrics.dialogMaxWidth)}×${Math.round(mobileMetrics.dialogMaxHeight)}px\nButton height: ${mobileMetrics.buttonHeight}px\nBody font: ${mobileMetrics.bodyFontSize}px\nStart logo max: ${mobileMetrics.startLogoMaxWidth}×${mobileMetrics.startLogoMaxHeight}px\nStart button: ${mobileMetrics.startButtonWidth}×${mobileMetrics.startButtonHeight}px\nSettings row: ${mobileMetrics.settingsRowHeight}px\nDeveloper: ${mobileMetrics.developerPanelWidth}×${mobileMetrics.developerPanelMaxHeight}px` : '';
  const android = androidWindowMetrics();
  const runtimeDetails = android ? `\nRuntime: Android App\nAndroid: ${android.androidRelease} (API ${android.sdkInt})\nWebView: ${android.webView}\nDisplay px: ${android.physicalWidthPx}×${android.physicalHeightPx}\nApp window px: ${android.windowWidthPx}×${android.windowHeightPx}\nWebView px: ${android.webViewWidthPx}×${android.webViewHeightPx}\nDPR / density: ${window.devicePixelRatio.toFixed(2)} / ${android.density.toFixed(2)}\nInsets px T/R/B/L: ${android.safeTopPx}/${android.safeRightPx}/${android.safeBottomPx}/${android.safeLeftPx}\nGesture px T/R/B/L: ${android.gestureTopPx}/${android.gestureRightPx}/${android.gestureBottomPx}/${android.gestureLeftPx}\nSystem bars: ${android.systemBarsVisible ? 'visible' : 'hidden'}\nImmersive: ${android.immersive ? 'yes' : 'no'}` : '\nRuntime: browser';
  panel.querySelector<HTMLElement>('[data-testid="developer-board"]')!.textContent = `${APPLICATION_IDENTIFIER} ${PHASE_IDENTIFIER}\nBuild: ${BUILD_IDENTIFIER}${runtimeDetails}\nCache token: ${cacheVerificationStatus(location.search)} (${CACHE_VERIFICATION_TOKEN})\nEntry assets: ${entryAssets}\nProfile: ${profileLabel}\nGrid: ${boardLayout.rows}×${boardLayout.columns}\nTiles: ${activeTiles.length || level.tileCount}\nLayout: ${level.layoutTemplate}\nVisible tile coverage: ${visibleCoverage === null ? 'pending' : `${visibleCoverage.toFixed(1)}%`}\nSpecies: ${activeTiles.length ? new Set(activeTiles).size : level.uniqueTileTypes}\nPhysical: ${window.innerWidth}×${window.innerHeight}\nVisual: ${Math.round(viewport.width)}×${Math.round(viewport.height)}\nSafe: ${Math.round(layout.safeWidth)}×${Math.round(layout.safeHeight)}${responsiveDetails}\nLogical: ${Math.round(layout.logicalWidth)}×${layout.logicalHeight}\nScale: ${stageScale}\nOffset: ${Math.round(layout.offsetX)},${Math.round(layout.offsetY)}\nBoard: ${boardElement.clientWidth}×${boardElement.clientHeight}px / ${Math.round(boardVisualRect.width)}×${Math.round(boardVisualRect.height)}px\nTile: ${tileVisualRect ? `${Math.round(tileVisualRect.width / numericStageScale)}px / ${tileVisualRect.width.toFixed(1)}px` : 'n/a'}\nBias: ${level.adjacencyBias.toFixed(3)}\nSeed: ${persistedProgress.currentStageSeed}`;
  panel.querySelector<HTMLButtonElement>('[data-testid="developer-win"]')!.disabled = status !== 'playing';
  panel.querySelector<HTMLButtonElement>('[data-testid="developer-lose"]')!.disabled = status !== 'playing';
  panel.querySelector<HTMLButtonElement>('[data-testid="developer-pause"]')!.disabled = status !== 'playing';
  panel.querySelector<HTMLButtonElement>('[data-testid="developer-settings"]')!.disabled = status === 'menu';
  panel.querySelector<HTMLButtonElement>('[data-testid="developer-resume"]')!.disabled = status !== 'paused';
}

function setDeveloperStage(stage: number): void {
  progressState = setDeveloperProgressStage(progressState, stage);
  saveProgress(storage, progressState);
  updateDeveloperPanel();
  void startStage(progressState.currentStage);
}

function resetDeveloperProgress(): void {
  if (!window.confirm('Reset ALL progress?')) return;
  progressState = resetStoredDeveloperProgress(storage);
  window.location.reload();
}

function finishDeveloperStage(result: 'won' | 'lost'): void {
  if (status === 'playing') finish(result);
}

function openDeveloperSettings(): void {
  if (status === 'playing') pauseGame('user');
  if (status === 'paused') openSettings();
}

function openSettings(): void { settingsOpen = true; renderChrome(); queueMicrotask(() => settingsPanel.focus()); }
function closeSettings(): void { settingsOpen = false; renderChrome(); queueMicrotask(() => (status === 'paused' ? pausePanel : menu).focus()); }

function mountLocalizedUi(): void {
  startScreenVideo?.destroy();
  startScreenPortraitStandardVideo?.destroy();
  startScreenPortraitTallVideo?.destroy();
  menu = createStartMenu(currentLocale());
  const startBackground = menu.querySelector<HTMLElement>('.ui-start-menu__background-layer')!;
  startBackgroundRoot.replaceChildren(startBackground);
  startMenuRoot.replaceChildren(menu);
  const isPortraitMobile = () => app.dataset.deviceProfile === 'mobile' && innerHeight > innerWidth;
  startScreenVideo = createStartScreenVideoController(startBackground.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video--landscape')!, () => !isPortraitMobile());
  startScreenPortraitStandardVideo = createStartScreenVideoController(startBackground.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video--portrait-standard')!, () => isPortraitMobile() && innerWidth / innerHeight >= .5);
  startScreenPortraitTallVideo = createStartScreenVideoController(startBackground.querySelector<HTMLVideoElement>('.ui-start-menu__ambient-video--portrait-tall')!, () => isPortraitMobile() && innerWidth / innerHeight < .5);
  if (status === 'menu') { startScreenVideo.activate(); startScreenPortraitStandardVideo.activate(); startScreenPortraitTallVideo.activate(); }
  pausePanel = createPauseMenu(currentLocale());
  pauseMenuRoot.replaceChildren(pausePanel);
  settingsPanel = createSettingsMenu(settingsState, currentLocale(), deviceProfile.id === 'mobile' && isAndroidApp());
  settingsMenuRoot.replaceChildren(settingsPanel);
  pauseMenuActions = pausePanel.querySelector<HTMLElement>('[data-testid="pause-menu-actions"]')!;
  resultActions.replaceChildren(
    createUIButton({ label: t(currentLocale(), 'result.nextStage'), theme: 'primary', size: 'medium', testId: 'next-level-button', className: 'phone-action phone-action--primary' }),
    createUIButton({ label: t(currentLocale(), 'menu.mainMenu'), theme: 'warning', size: 'medium', testId: 'menu-return-button', className: 'phone-action phone-action--secondary' }),
  );
  menu.querySelector<HTMLButtonElement>('[data-testid="play-button"]')!.addEventListener('click', startCurrentStageFromMenu);
  menu.querySelector<HTMLButtonElement>('[data-testid="continue-button"]')!.addEventListener('click', startCurrentStageFromMenu);
  menu.querySelector<HTMLButtonElement>('[data-testid="menu-settings-button"]')!.addEventListener('click', openSettings);
  menu.querySelector<HTMLButtonElement>('[data-testid="exit-button"]')!.addEventListener('click', () => {
    if (isAndroidApp()) window.OpenLinkAndroid?.finishApp(); else window.close();
  });
  pausePanel.querySelector<HTMLButtonElement>('[data-testid="resume-button"]')!.addEventListener('click', resumeGame);
  pausePanel.querySelector<HTMLButtonElement>('[data-testid="pause-settings-button"]')!.addEventListener('click', openSettings);
  pausePanel.querySelector<HTMLButtonElement>('[data-testid="pause-menu-main-menu-button"]')!.addEventListener('click', returnToMenu);
  settingsPanel.querySelector<HTMLButtonElement>('[data-testid="settings-back-button"]')!.addEventListener('click', closeSettings);
  const musicSetting = settingsPanel.querySelector<HTMLInputElement>('[data-testid="settings-music"]')!;
  const soundSetting = settingsPanel.querySelector<HTMLInputElement>('[data-testid="settings-sound"]')!;
  const languageSetting = settingsPanel.querySelector<HTMLSelectElement>('[data-testid="settings-language"]')!;
  musicSetting.addEventListener('change', () => applySettings({ ...settingsState, musicVolume: Number(musicSetting.value) }));
  soundSetting.addEventListener('change', () => applySettings({ ...settingsState, soundVolume: Number(soundSetting.value) }));
  languageSetting.addEventListener('change', () => applySettings({ ...settingsState, language: languageSetting.value === 'en' ? 'en' : 'zh-CN' }));
  settingsPanel.querySelector<HTMLButtonElement>('[data-testid="settings-default-button"]')!.addEventListener('click', () => applySettings({ ...DEFAULT_SETTINGS }));
  resultActions.querySelector<HTMLButtonElement>('[data-testid="next-level-button"]')!.addEventListener('click', startCurrentStageFromMenu);
  resultActions.querySelector<HTMLButtonElement>('[data-testid="menu-return-button"]')!.addEventListener('click', returnToMenu);
}

function applySettings(next: GameSettings): void {
  const localeChanged = settingsState.language !== next.language;
  settingsState = next;
  saveSettings(storage, settingsState);
  audioManager.setSfxVolume(settingsState.soundVolume / 100);
  musicPlayer.setMusicVolume(settingsState.musicVolume / 100);
  document.documentElement.lang = settingsState.language;
  if (localeChanged) mountLocalizedUi();
  renderChrome();
}

const initialViewport = currentVirtualViewport(appShell);
const initialSafeLayout = adaptiveStageLayout(initialViewport);
deviceProfile = resolveDeviceGameplayProfile({ viewportWidth: initialSafeLayout.safeWidth, viewportHeight: initialSafeLayout.safeHeight, coarsePointer: coarsePointerQuery.matches, hoverCapable: hoverQuery.matches, runtime: isAndroidApp() ? 'android-app' : 'browser' });
app.dataset.deviceProfile = deviceProfile.id;
if (deviceProfile.id === 'mobile') applyMobileResponsiveMetrics(app, mobileResponsiveMetrics(initialSafeLayout.safeWidth, initialSafeLayout.safeHeight));
mountLocalizedUi();
applySettings(settingsState);
boardElement.addEventListener('contextmenu', (event) => { if ((event.target as Element).closest('.tile img')) event.preventDefault(); });
if (DEV_TOOLS) {
  const developerPanel = app.querySelector<HTMLElement>('[data-testid="developer-panel"]')!;
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-toggle"]')!.addEventListener('click', () => {
    developerPanel.toggleAttribute('data-expanded');
    developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-toggle"]')!.setAttribute('aria-expanded', String(developerPanel.hasAttribute('data-expanded')));
    updateDeveloperPanel();
  });
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-reset"]')!.addEventListener('click', resetDeveloperProgress);
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-win"]')!.addEventListener('click', () => finishDeveloperStage('won'));
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-lose"]')!.addEventListener('click', () => finishDeveloperStage('lost'));
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-pause"]')!.addEventListener('click', () => pauseGame('user'));
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-settings"]')!.addEventListener('click', openDeveloperSettings);
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-resume"]')!.addEventListener('click', resumeGame);
  const jumpDialog = developerPanel.querySelector<HTMLElement>('[data-testid="developer-jump-dialog"]')!;
  const jumpInput = developerPanel.querySelector<HTMLInputElement>('[data-testid="developer-jump-input"]')!;
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-jump"]')!.addEventListener('click', () => { jumpInput.value = String(progressState.currentStage); jumpDialog.hidden = false; jumpInput.focus(); });
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-jump-confirm"]')!.addEventListener('click', () => { setDeveloperStage(parseDeveloperJump(jumpInput.value, progressState.currentStage)); jumpDialog.hidden = true; });
  developerPanel.querySelector<HTMLButtonElement>('[data-testid="developer-jump-cancel"]')!.addEventListener('click', () => { jumpDialog.hidden = true; });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'F6') { event.preventDefault(); finishDeveloperStage('won'); }
    if (event.key === 'F7') { event.preventDefault(); finishDeveloperStage('lost'); }
    if (event.key === 'F8') { event.preventDefault(); resetDeveloperProgress(); }
  });
}
function requestStageLayout(): void {
  const generation = loadGeneration;
  requestAnimationFrame(() => {
    if (generation !== loadGeneration) return;
    updateBoardStageLayout(); renderBoard();
  });
}

virtualStage = createVirtualStageController(appShell, () => {
  if (app.dataset.deviceProfile === 'mobile') {
    const viewport = currentVirtualViewport(appShell);
    applyMobileResponsiveMetrics(app, mobileResponsiveMetrics(viewport.width - viewport.safeLeft - viewport.safeRight, viewport.height - viewport.safeTop - viewport.safeBottom));
  }
  updateBoardStageLayout();
  if (DEV_TOOLS) updateDeveloperPanel();
}, () => app.dataset.deviceProfile === 'mobile' ? 'mobile-fullscreen' : app.dataset.deviceProfile === 'desktop' ? 'desktop-fill' : 'adaptive-virtual');
window.addEventListener('orientationchange', requestStageLayout);
document.addEventListener('fullscreenchange', requestStageLayout);
document.addEventListener('fullscreenchange', () => audioManager.publishDebug());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && status === 'playing') pauseGame('visibility');
  if (!document.hidden) audioManager.recover();
});
window.addEventListener('focus', () => audioManager.recover());
if (isAndroidApp()) {
  applyAndroidSafeArea(); requestAndroidImmersive();
  window.addEventListener('openlink:android-insets', () => { applyAndroidSafeArea(); requestStageLayout(); });
  window.addEventListener('openlink:android-pause', () => { if (status === 'playing') pauseGame('visibility'); });
  window.addEventListener('openlink:android-resume', () => { applyAndroidSafeArea(); requestAndroidImmersive(); audioManager.recover(); requestStageLayout(); });
  window.addEventListener('openlink:android-back', () => {
    if (settingsOpen) { closeSettings(); return; }
    if (status === 'playing') { pauseGame('user'); return; }
    if (status === 'paused') { resumeGame(); return; }
    if (status === 'menu') window.OpenLinkAndroid?.finishApp();
  });
}
let unlockPending = false;
const removeUnlockListeners = (): void => {
  window.removeEventListener('click', unlockMenuMusic, true);
  window.removeEventListener('keydown', unlockMenuMusic, true);
};
const unlockMenuMusic = (event: Event): void => {
  if (unlockPending || audioManager.isUserUnlocked) return;
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('button, [role="button"]') : null;
  const validKeyboardActivation = event instanceof KeyboardEvent && (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar');
  if (!target || (event instanceof KeyboardEvent && !validKeyboardActivation)) return;
  unlockPending = true;
  const entersGameplay = target.dataset.testid === 'play-button' || target.dataset.testid === 'continue-button';
  const unlockPromise = audioManager.unlock();
  if (status === 'menu' && !entersGameplay) void musicPlayer.playMenu();
  void unlockPromise.then((unlocked) => {
    unlockPending = false;
    if (!unlocked) return;
    removeUnlockListeners();
    musicPlayer.ensurePlayback();
  });
};
window.addEventListener('click', unlockMenuMusic, true);
window.addEventListener('keydown', unlockMenuMusic, true);
void musicPlayer.preloadMenuMusic().then(() => audioManager.attemptAutoplay(async () => {
  if (status !== 'menu') return false;
  await musicPlayer.playMenu(); return true;
})).then((started) => { if (started) removeUnlockListeners(); });
renderChrome();
