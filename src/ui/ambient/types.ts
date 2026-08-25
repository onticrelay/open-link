export interface BackgroundCoverMap { scale: number; offsetX: number; offsetY: number; width: number; height: number; }
export interface SourceRect { x: number; y: number; width: number; height: number; }
export interface AmbientEffects { readonly element: HTMLElement; init(): void; start(): void; pause(): void; resume(): void; destroy(): void; mapBackgroundRectToViewport(rect: SourceRect): DOMRect; }
