import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createBoard } from '../src/core/board';
import { allThemes } from '../src/themes';
import { tileAssetsForTheme } from '../src/ui/tile-assets';
import { COPIES_PER_TILE_TYPE, DESKTOP_BOARD_LAYOUT, MOBILE_BOARD_LAYOUT, TOTAL_TILES } from '../src/ui/board-layout';

describe('theme tile assets', () => {
  it.each(allThemes)('$displayName declares 24 unique, available tile assets', (theme) => {
    const assets = tileAssetsForTheme(theme, '/games/open-link/');
    expect(assets).toHaveLength(24);
    expect(new Set(assets.map(({ id }) => id)).size).toBe(24);
    expect(new Set(assets.map(({ image }) => image)).size).toBe(24);
    expect(assets.every(({ image }) => fs.existsSync(`public/${theme.assetPath}${image}`))).toBe(true);
    expect(assets.every(({ url }) => url.startsWith(`/games/open-link/${theme.assetPath}`))).toBe(true);
  });

  it.each(allThemes)('$displayName manifest exactly covers its asset directories', (theme) => {
    const assetDirectories = fs.readdirSync(path.join('public', theme.assetPath), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    const manifestIds = [...theme.tileIds].sort();
    expect(manifestIds).toEqual(assetDirectories);
  });

  it('creates the 96-tile desktop population with four copies from one selected theme', () => {
    const theme = allThemes[2]!;
    const ids = tileAssetsForTheme(theme, '/').map(({ id }) => id);
    const board = createBoard(ids, DESKTOP_BOARD_LAYOUT.rows, TOTAL_TILES / DESKTOP_BOARD_LAYOUT.rows, () => 0.5);
    const counts = new Map<string, number>();
    board.flat().forEach((id) => { if (id) counts.set(id, (counts.get(id) ?? 0) + 1); });
    expect(board.flat()).toHaveLength(TOTAL_TILES);
    expect([...counts.keys()].every((id) => ids.includes(id))).toBe(true);
    expect([...counts.values()].every((count) => count === COPIES_PER_TILE_TYPE)).toBe(true);
  });

  it('creates 48 portrait mobile tiles with four copies from one selected theme', () => {
    const ids = tileAssetsForTheme(allThemes[2]!, '/').map(({ id }) => id).slice(0, 12);
    const board = createBoard(ids, MOBILE_BOARD_LAYOUT.rows, MOBILE_BOARD_LAYOUT.columns, () => 0.5);
    const counts = new Map<string, number>();
    board.flat().forEach((id) => { if (id) counts.set(id, (counts.get(id) ?? 0) + 1); });
    expect(board.flat()).toHaveLength(48);
    expect(counts.size).toBe(12);
    expect([...counts.values()].every((count) => count === COPIES_PER_TILE_TYPE)).toBe(true);
  });
});
