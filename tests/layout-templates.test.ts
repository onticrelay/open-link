import { describe, expect, it } from 'vitest';
import { createLayoutPositions, LAYOUT_DIFFICULTY, LEVEL_LAYOUT_IDS } from '../src/levels/layout-templates';
const keys = (points: { row:number; col:number }[]) => new Set(points.map((p) => `${p.row},${p.col}`));
describe('layout templates and difficulty profiles', () => {
  it.each(LEVEL_LAYOUT_IDS)('%s returns unique in-range positions on both mappings', (layout) => { for (const [rows, cols] of [[8,12],[12,8]]) { const points = createLayoutPositions(layout, rows!, cols!, 52); expect(points).toHaveLength(52); expect(keys(points).size).toBe(52); expect(points.every((p) => p.row >= 0 && p.row < rows! && p.col >= 0 && p.col < cols!)).toBe(true); } });
  it('keeps early layouts non-mature and old open layouts mature-only', () => { for (const layout of ['compact-rectangle','very-light-gap','compact-small-gaps','shallow-center-hole','near-full-small-gaps'] as const) expect(LAYOUT_DIFFICULTY[layout].matureOnly).toBe(false); expect(LAYOUT_DIFFICULTY.cross.estimatedDifficultyOffset).toBeLessThan(0); expect(LAYOUT_DIFFICULTY['twin-islands'].exposedEdgeFactor).toBeGreaterThan(LAYOUT_DIFFICULTY['compact-rectangle'].exposedEdgeFactor); });
  it('keeps shallow gaps gentler than the old center hole', () => { expect(LAYOUT_DIFFICULTY['shallow-center-hole'].openCorridorFactor).toBeLessThan(LAYOUT_DIFFICULTY['center-hole'].openCorridorFactor); const shallow = keys(createLayoutPositions('shallow-center-hole', 8, 12, 64)); expect(shallow.size).toBe(64); });
  it('makes Random Holes vary safely while preserving central symmetry and the requested count', () => { const seeded=(seed:number)=>{ let value=seed; return()=>{ value=(value*1664525+1013904223)>>>0; return value/4294967296; }; }; const shapes=Array.from({length:100},(_,seed)=>createLayoutPositions('random-holes',8,12,84,seeded(seed))); expect(new Set(shapes.map((shape)=>JSON.stringify(shape))).size).toBeGreaterThan(10); for(const points of shapes) { const selected=keys(points); expect(points).toHaveLength(84); expect(points.every(({row,col})=>selected.has(`${7-row},${11-col}`))).toBe(true); } });
  it('rejects overflow', () => expect(() => createLayoutPositions('ring', 8, 12, 97)).toThrow());
  it('keeps every shared template valid on the Phase 23.15 5x10 study canvas', () => {
    for (const layout of LEVEL_LAYOUT_IDS) {
      const points = createLayoutPositions(layout, 10, 5, 44, () => .5);
      expect(points).toHaveLength(44);
      expect(keys(points).size).toBe(44);
      expect(points.every(({ row, col }) => row >= 0 && row < 10 && col >= 0 && col < 5)).toBe(true);
    }
    const reachesTenthRow = LEVEL_LAYOUT_IDS.filter((layout) => createLayoutPositions(layout, 10, 5, 44, () => .5).some(({ row }) => row === 9));
    expect(reachesTenthRow.length).toBeGreaterThan(0);
  });
});
