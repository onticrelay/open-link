export const VIRTUAL_STAGE = { width: 1280, height: 720 } as const;

export interface VirtualViewport {
  readonly width: number; readonly height: number;
  readonly offsetLeft: number; readonly offsetTop: number;
  readonly safeTop: number; readonly safeRight: number; readonly safeBottom: number; readonly safeLeft: number;
}

export interface AdaptiveStageLayout {
  readonly safeWidth: number; readonly safeHeight: number;
  readonly logicalWidth: number; readonly logicalHeight: number; readonly scale: number;
  readonly offsetX: number; readonly offsetY: number;
}

export type StagePresentationMode = 'adaptive-virtual' | 'desktop-fill' | 'mobile-fullscreen';

export function presentationStageLayout(viewport: VirtualViewport, mode: StagePresentationMode): AdaptiveStageLayout {
  if (mode === 'adaptive-virtual') return adaptiveStageLayout(viewport);
  if (mode === 'desktop-fill') return desktopFillStageLayout(viewport);
  const safeWidth = Math.max(0, viewport.width - viewport.safeLeft - viewport.safeRight);
  const safeHeight = Math.max(0, viewport.height - viewport.safeTop - viewport.safeBottom);
  return {
    safeWidth, safeHeight, logicalWidth: safeWidth, logicalHeight: safeHeight, scale: 1,
    offsetX: viewport.offsetLeft + viewport.safeLeft,
    offsetY: viewport.offsetTop + viewport.safeTop,
  };
}

/** Keeps the 1280px Desktop design width while extending taller logical canvases. */
export function desktopFillStageLayout(viewport: VirtualViewport): AdaptiveStageLayout {
  const safeWidth = Math.max(0, viewport.width - viewport.safeLeft - viewport.safeRight);
  const safeHeight = Math.max(0, viewport.height - viewport.safeTop - viewport.safeBottom);
  const scale = Math.max(0, Math.min(safeWidth / VIRTUAL_STAGE.width, safeHeight / VIRTUAL_STAGE.height));
  const logicalWidth = scale > 0 ? safeWidth / scale : VIRTUAL_STAGE.width;
  const logicalHeight = scale > 0 ? safeHeight / scale : VIRTUAL_STAGE.height;
  return {
    safeWidth, safeHeight, logicalWidth, logicalHeight, scale,
    offsetX: viewport.offsetLeft + viewport.safeLeft,
    offsetY: viewport.offsetTop + viewport.safeTop,
  };
}

export function adaptiveStageLayout(viewport: VirtualViewport): AdaptiveStageLayout {
  const safeWidth = Math.max(0, viewport.width - viewport.safeLeft - viewport.safeRight);
  const safeHeight = Math.max(0, viewport.height - viewport.safeTop - viewport.safeBottom);
  const referenceAspect = VIRTUAL_STAGE.width / VIRTUAL_STAGE.height;
  const safeAspect = safeHeight > 0 ? safeWidth / safeHeight : 0;
  const scale = Math.max(0, safeAspect >= referenceAspect ? safeHeight / VIRTUAL_STAGE.height : safeWidth / VIRTUAL_STAGE.width);
  const logicalWidth = safeAspect >= referenceAspect && scale > 0 ? safeWidth / scale : VIRTUAL_STAGE.width;
  const visualWidth = logicalWidth * scale;
  const visualHeight = VIRTUAL_STAGE.height * scale;
  return {
    safeWidth, safeHeight, logicalWidth, logicalHeight: VIRTUAL_STAGE.height, scale,
    offsetX: viewport.offsetLeft + viewport.safeLeft + (safeWidth - visualWidth) / 2,
    offsetY: viewport.offsetTop + viewport.safeTop + (safeHeight - visualHeight) / 2,
  };
}

export function virtualStageScale(viewport: VirtualViewport): number {
  return adaptiveStageLayout(viewport).scale;
}

function cssPixel(style: CSSStyleDeclaration, property: string): number {
  return Number.parseFloat(style.getPropertyValue(property)) || 0;
}

export function currentVirtualViewport(element: HTMLElement): VirtualViewport {
  const visual = window.visualViewport;
  const style = getComputedStyle(element);
  return {
    width: visual?.width ?? document.documentElement.clientWidth,
    height: visual?.height ?? document.documentElement.clientHeight,
    offsetLeft: visual?.offsetLeft ?? 0,
    offsetTop: visual?.offsetTop ?? 0,
    safeTop: cssPixel(style, '--safe-area-top'), safeRight: cssPixel(style, '--safe-area-right'),
    safeBottom: cssPixel(style, '--safe-area-bottom'), safeLeft: cssPixel(style, '--safe-area-left'),
  };
}

export function createVirtualStageController(viewportElement: HTMLElement, onLayout: () => void, presentationMode: () => StagePresentationMode = () => 'adaptive-virtual'): { update(): void; destroy(): void } {
  let frame = 0;
  const update = (): void => {
    const viewport = currentVirtualViewport(viewportElement);
    const layout = presentationStageLayout(viewport, presentationMode());
    viewportElement.style.setProperty('--visual-viewport-width', `${viewport.width}px`);
    viewportElement.style.setProperty('--visual-viewport-height', `${viewport.height}px`);
    viewportElement.style.setProperty('--visual-viewport-left', `${viewport.offsetLeft}px`);
    viewportElement.style.setProperty('--visual-viewport-top', `${viewport.offsetTop}px`);
    viewportElement.style.setProperty('--safe-viewport-width', `${layout.safeWidth}px`);
    viewportElement.style.setProperty('--safe-viewport-height', `${layout.safeHeight}px`);
    viewportElement.style.setProperty('--virtual-stage-width', `${layout.logicalWidth}px`);
    viewportElement.style.setProperty('--virtual-stage-height', `${layout.logicalHeight}px`);
    viewportElement.style.setProperty('--virtual-stage-scale', String(layout.scale));
    viewportElement.style.setProperty('--virtual-stage-offset-x', `${layout.offsetX}px`);
    viewportElement.style.setProperty('--virtual-stage-offset-y', `${layout.offsetY}px`);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(onLayout);
  };
  const observer = new ResizeObserver(update); observer.observe(viewportElement);
  window.addEventListener('resize', update); window.addEventListener('orientationchange', update);
  window.visualViewport?.addEventListener('resize', update); window.visualViewport?.addEventListener('scroll', update);
  update();
  return { update, destroy(): void {
    cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update);
    window.visualViewport?.removeEventListener('resize', update); window.visualViewport?.removeEventListener('scroll', update);
  } };
}
