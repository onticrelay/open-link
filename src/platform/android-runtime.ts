export interface AndroidWindowMetrics {
  runtime: 'android-app'; buildId: string; androidRelease: string; sdkInt: number; webView: string;
  physicalWidthPx: number; physicalHeightPx: number; windowWidthPx: number; windowHeightPx: number;
  webViewWidthPx: number; webViewHeightPx: number; density: number;
  safeTopPx: number; safeRightPx: number; safeBottomPx: number; safeLeftPx: number;
  gestureTopPx: number; gestureRightPx: number; gestureBottomPx: number; gestureLeftPx: number;
  systemBarsVisible: boolean; immersive: boolean;
}
interface AndroidBridge { getRuntimeMetrics(): string; requestImmersive(): void; finishApp(): void; }
declare global { interface Window { OpenLinkAndroid?: AndroidBridge; } }
export function isAndroidApp(): boolean { return Boolean(window.OpenLinkAndroid); }
export function androidWindowMetrics(): AndroidWindowMetrics | null {
  try { const raw = window.OpenLinkAndroid?.getRuntimeMetrics(); return raw ? JSON.parse(raw) as AndroidWindowMetrics : null; } catch { return null; }
}
export function applyAndroidSafeArea(metrics = androidWindowMetrics()): void {
  if (!metrics) return;
  const density = metrics.density || 1; const root = document.documentElement;
  root.dataset.runtime = 'android-app';
  const shell = document.querySelector<HTMLElement>('.app-shell');
  const values = {
    top: `${metrics.safeTopPx / density}px`, right: `${metrics.safeRightPx / density}px`,
    bottom: `${metrics.safeBottomPx / density}px`, left: `${metrics.safeLeftPx / density}px`,
  };
  root.style.setProperty('--android-safe-area-top', values.top); root.style.setProperty('--android-safe-area-right', values.right);
  root.style.setProperty('--android-safe-area-bottom', values.bottom); root.style.setProperty('--android-safe-area-left', values.left);
  shell?.style.setProperty('--safe-area-top', values.top); shell?.style.setProperty('--safe-area-right', values.right);
  shell?.style.setProperty('--safe-area-bottom', values.bottom); shell?.style.setProperty('--safe-area-left', values.left);
}
export function requestAndroidImmersive(): void { window.OpenLinkAndroid?.requestImmersive(); }
