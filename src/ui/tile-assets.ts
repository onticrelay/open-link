import { tileImagePath, type ThemeManifest } from '../themes';

export interface TileAsset {
  id: string;
  image: string;
  url: string;
  loaded: boolean;
}

const normalizedBase = (base: string): string => base.endsWith('/') ? base : `${base}/`;
const assetPromises = new Map<string, Promise<TileAsset[]>>();
const preloadPromises = new Map<string, Promise<TileAsset[]>>();

export function tileAssetsForTheme(theme: ThemeManifest, baseUrl: string): TileAsset[] {
  const ids = new Set<string>();
  const images = new Set<string>();
  if (theme.tileIds.length !== 24) throw new Error(`${theme.displayName} must declare exactly 24 tile assets`);
  return theme.tileIds.map((id) => {
    const image = tileImagePath(theme, id);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !image.endsWith('.png') || image.startsWith('/') || image.includes('..')) {
      throw new Error(`Invalid asset path for ${id}`);
    }
    if (ids.has(id) || images.has(image)) throw new Error(`Duplicate asset in manifest: ${id}`);
    ids.add(id); images.add(image);
    return { id, image, url: `${normalizedBase(baseUrl)}${theme.assetPath}${image}`, loaded: false };
  });
}

export function loadTileAssets(theme: ThemeManifest): Promise<TileAsset[]> {
  let promise = assetPromises.get(theme.id);
  if (!promise) {
    promise = Promise.resolve(tileAssetsForTheme(theme, import.meta.env.BASE_URL));
    assetPromises.set(theme.id, promise);
  }
  return promise;
}

export function preloadTileAssets(theme: ThemeManifest, onProgress?: (loaded: number, total: number) => void): Promise<TileAsset[]> {
  let promise = preloadPromises.get(theme.id);
  if (!promise) {
    promise = loadTileAssets(theme).then(async (assets) => {
      let complete = 0;
      await Promise.all(assets.map((asset) => new Promise<void>((resolve) => {
        const image = new Image(); let settled = false;
        const finish = (loaded: boolean): void => { if (settled) return; settled = true; window.clearTimeout(timeout); asset.loaded = loaded; complete += 1; onProgress?.(complete, assets.length); resolve(); };
        const timeout = window.setTimeout(() => finish(false), 10_000);
        image.onload = () => finish(true); image.onerror = () => finish(false); image.src = asset.url;
      })));
      return assets;
    }).catch((error: unknown) => { preloadPromises.delete(theme.id); throw error; });
    preloadPromises.set(theme.id, promise);
  }
  return promise;
}

export function tileAssetMap(assets: readonly TileAsset[]): ReadonlyMap<string, TileAsset> { return new Map(assets.map((asset) => [asset.id, asset])); }
