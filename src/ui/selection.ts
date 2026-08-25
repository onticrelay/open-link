import type { Coordinate } from '../core/types';
import type { SelectionSnapshot } from './ui-contracts';

export interface SelectionRuntime {
  readonly element: HTMLElement;
  update(snapshot: SelectionSnapshot, resolveTile: (coordinate: Coordinate) => HTMLButtonElement | null): void;
  clear(): void;
  destroy(): void;
}

const coordinateKey = ({ row, col }: Coordinate): string => `${row}:${col}`;

/**
 * Owns Board-local selected and hint visual markers. It stores no game state
 * and never receives pointer input; Board supplies every snapshot update.
 */
export function createSelectionRuntime(): SelectionRuntime {
  const element = document.createElement('div');
  element.className = 'ui-selection-layer';
  element.setAttribute('aria-hidden', 'true');
  const selectedTiles = new Map<string, HTMLButtonElement>();
  const hintedTiles = new Map<string, HTMLButtonElement>();

  const updateMarkers = (
    active: Map<string, HTMLButtonElement>,
    next: readonly Coordinate[],
    className: 'selected' | 'hinted',
    resolveTile: (coordinate: Coordinate) => HTMLButtonElement | null,
  ): void => {
    const nextKeys = new Set(next.map(coordinateKey));
    active.forEach((tile, key) => {
      if (nextKeys.has(key)) return;
      tile.classList.remove(className);
      if (className === 'selected') tile.setAttribute('aria-pressed', 'false');
      active.delete(key);
    });
    next.forEach((coordinate) => {
      const key = coordinateKey(coordinate);
      const tile = resolveTile(coordinate);
      if (!tile) return;
      tile.classList.add(className);
      if (className === 'selected') tile.setAttribute('aria-pressed', 'true');
      active.set(key, tile);
    });
  };

  const clear = (): void => {
    selectedTiles.forEach((tile) => { tile.classList.remove('selected'); tile.setAttribute('aria-pressed', 'false'); });
    hintedTiles.forEach((tile) => tile.classList.remove('hinted'));
    selectedTiles.clear();
    hintedTiles.clear();
  };

  return {
    element,
    update(snapshot, resolveTile) {
      updateMarkers(selectedTiles, snapshot.selected ? [snapshot.selected] : [], 'selected', resolveTile);
      updateMarkers(hintedTiles, snapshot.hint ? [snapshot.hint.start, snapshot.hint.end] : [], 'hinted', resolveTile);
    },
    clear,
    destroy() { clear(); element.remove(); },
  };
}
