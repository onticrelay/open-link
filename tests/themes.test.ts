import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findAvailableMatch } from '../src/core/matches';
import { chooseTheme } from '../src/core/themes';
import { generateLevelBoard } from '../src/levels/level-generator';
import { getStageDefinition } from '../src/levels/level-config';
import { shuffleRemaining } from '../src/core/shuffle';
import { allThemes, type ThemeManifest } from '../src/themes';

const THEME_IDS = ['food-dessert', 'japanese-food', 'coffee-shop', 'forest', 'ocean', 'cozy-home', 'space', 'art-studio'] as const;
const ART_STUDIO_TILE_IDS = ['artist-apron', 'brush-holder', 'canvas', 'ceramic-palette', 'cleaning-rag', 'color-wheel', 'desk-lamp', 'drawing-board', 'easel', 'eraser', 'fountain-pen', 'glue-bottle', 'ink-bottle', 'masking-tape', 'paint-brush', 'paint-bucket', 'paint-palette', 'paint-tube', 'pencil', 'pencil-sharpener', 'scissors', 'sketchbook', 'spray-bottle', 'watercolor-set'];
const WORLD_BACKGROUND_PATHS = {
  'food-dessert': 'assets/worlds/dessert/scenes/dessert-world-master.png',
  'japanese-food': 'assets/worlds/japan/scenes/japan-world-master.png?v=20260723-161708',
  'coffee-shop': 'assets/worlds/coffee/scenes/coffee-world-master.png',
  forest: 'assets/worlds/forest/scenes/forest-world-master.png',
  ocean: 'assets/worlds/ocean/scenes/ocean-world-master.png',
  'cozy-home': 'assets/worlds/cozy/scenes/cozy-world-master.png',
  space: 'assets/worlds/speace/scenes/speace-world-master.png',
  'art-studio': 'assets/worlds/art/scenes/art-world-master.png',
} as const;
const FOREST_BACKGROUND_PROFILE = {
  position: 'center center',
  blur: { topPx: 3.5, upperMiddlePx: 2, boardAreaPx: 0.75 },
  overlay: { color: '#b87945', opacity: 0.04 },
} as const;

describe('data-driven theme registry', () => {
  it('loads and aggregates exactly the eight supported theme manifests', () => {
    expect(allThemes.map(({ id }) => id)).toEqual(THEME_IDS);
    expect(allThemes).toHaveLength(8);
    expect(new Set(allThemes.map(({ id }) => id)).size).toBe(8);
    expect(allThemes.map(({ id }) => id)).not.toContain('toy-room');
  });

  it('keeps every manifest schema-complete with 24 unique canonical tile IDs', () => {
    allThemes.forEach((theme) => {
      const schema: ThemeManifest = theme;
      expect(schema.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(schema.displayName).not.toHaveLength(0);
      expect(schema.icon).not.toHaveLength(0);
      expect(schema.assetPath).toBe(`assets/tiles/${schema.id}/`);
      expect(schema.tileIds).toHaveLength(24);
      expect(new Set(schema.tileIds).size).toBe(24);
      expect(schema.tileIds.every((tileId) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tileId))).toBe(true);
      expect(schema.background === undefined || !schema.background.image.startsWith('/')).toBe(true);
      expect(schema.preview === undefined || !schema.preview.startsWith('/')).toBe(true);
      expect(schema.music === undefined || !schema.music.startsWith('/')).toBe(true);
      expect(schema.ambient === undefined || !schema.ambient.startsWith('/')).toBe(true);
      expect(schema.accentColor === undefined || /^#[0-9A-Fa-f]{6}$/.test(schema.accentColor)).toBe(true);
      expect(schema.loadingQuote === undefined || schema.loadingQuote.length > 0).toBe(true);
    });
  });

  it('supports optional bundle metadata without requiring unprovided media assets', () => {
    const forest = allThemes.find((theme) => theme.id === 'forest');
    const ocean = allThemes.find((theme) => theme.id === 'ocean');
    const artStudio = allThemes.find((theme) => theme.id === 'art-studio');
    expect(forest?.accentColor).toBe('#5D7C46');
    expect(forest?.loadingQuote).toBe('Take a quiet walk beneath the trees.');
    expect(ocean?.accentColor).toBe('#3D8EC9');
    expect(ocean?.loadingQuote).toBe('Listen to the waves.');
    expect(artStudio?.loadingQuote).toBe('Every masterpiece begins with a sketch.');
    expect(allThemes.every((theme) => {
      const schema: ThemeManifest = theme;
      return schema.preview === undefined && schema.music === undefined && schema.ambient === undefined;
    })).toBe(true);
    expect(forest?.background).toEqual({ image: WORLD_BACKGROUND_PATHS.forest, ...FOREST_BACKGROUND_PROFILE });
    allThemes.forEach((theme) => {
      expect(theme.background).toEqual({ image: WORLD_BACKGROUND_PATHS[theme.id], ...FOREST_BACKGROUND_PROFILE });
      expect(theme.background?.blur).toEqual(forest?.background?.blur);
      expect(theme.background?.overlay).toEqual(forest?.background?.overlay);
      expect(fs.existsSync(`public/${(theme.background?.image ?? '').split('?')[0]}`)).toBe(true);
    });
  });

  it('loads Art Studio with its supplied canonical tile directory IDs', () => {
    const artStudio = allThemes.find((theme) => theme.id === 'art-studio');
    expect(artStudio?.displayName).toBe('Art Studio');
    expect(artStudio?.assetPath).toBe('assets/tiles/art-studio/');
    expect(artStudio?.tileIds).toEqual(ART_STUDIO_TILE_IDS);
  });

  it('builds a board using only the current theme tile identities', () => {
    const theme = allThemes[1]!;
    const board = generateLevelBoard(getStageDefinition(10, 7), theme.tileIds, 8, 12, () => .4);
    const ids = new Set<string>(theme.tileIds);
    expect(board.flat().filter(Boolean).every((tile) => ids.has(tile!))).toBe(true);
  });

  it('randomizes a new theme for start and post-win sessions without consecutive repeats', () => {
    const started = chooseTheme(allThemes, null, () => 0);
    const afterWin = chooseTheme(allThemes, started.id, () => .99);
    expect(afterWin.id).not.toBe(started.id);
  });

  it('keeps the active theme intact while shuffle, hint lookup, and pause-state work occur', () => {
    const theme = chooseTheme(allThemes, null, () => .7);
    const ids = theme.tileIds;
    const board = generateLevelBoard(getStageDefinition(10, 9), ids, 8, 12, () => .3);
    const before = theme.id;
    expect(shuffleRemaining(board).ok).toBe(true);
    expect(findAvailableMatch(board)).not.toBeNull();
    expect(theme.id).toBe(before);
  });
});
