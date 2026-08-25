import type { TileProps } from './ui-contracts';

export interface TileRuntime {
  readonly element: HTMLButtonElement;
  readonly removed: boolean;
  update(props: TileProps): void;
  beginRemoval(): void;
  flashInvalid(): void;
  destroy(): void;
}

/** Renders one supplied Tile view and emits its coordinate intent unchanged. */
export function createTileRuntime(initialProps: TileProps): TileRuntime {
  const element = document.createElement('button');
  element.className = 'tile';
  element.type = 'button';
  element.draggable = false;
  let props = initialProps;
  let removed = false;
  let invalidTimer: number | null = null;

  const renderArtwork = (): void => {
    element.dataset.tileId = props.tile.id;
    element.dataset.assetState = props.tile.asset.url ? 'loaded' : 'fallback';
    if (props.tile.asset.url) {
      const image = document.createElement('img');
      image.src = props.tile.asset.url;
      image.alt = '';
      image.draggable = false;
      image.width = 512;
      image.height = 512;
      element.replaceChildren(image);
      return;
    }
    const fallback = document.createElement('span');
    fallback.className = 'missing-tile';
    fallback.ariaHidden = 'true';
    fallback.textContent = '◆';
    element.replaceChildren(fallback);
  };

  const finishRemoval = (): void => {
    if (!element.classList.contains('removing')) return;
    element.classList.remove('removing', 'selected', 'hinted', 'invalid');
    element.classList.add('removed');
    element.setAttribute('aria-hidden', 'true');
    element.replaceChildren();
    removed = true;
  };

  const beginRemoval = (): void => {
    if (removed || element.classList.contains('removing')) return;
    element.classList.remove('selected', 'hinted', 'invalid');
    element.classList.add('removing');
    element.disabled = true;
    element.tabIndex = -1;
    element.setAttribute('aria-hidden', 'true');
    element.addEventListener('animationend', (event) => {
      if (event.animationName === 'tile-remove') finishRemoval();
    }, { once: true });
  };

  const render = (): void => {
    element.dataset.row = String(props.coordinate.row);
    element.dataset.col = String(props.coordinate.col);
    element.setAttribute('aria-label', props.tile.accessibleName);
    element.setAttribute('aria-pressed', String(props.selected));
    element.disabled = props.disabled;
    if (props.animation.phase === 'removing') beginRemoval();
    if (props.animation.phase === 'invalid') element.classList.add('invalid');
  };

  element.addEventListener('pointerup', () => {
    if (element.disabled || removed) return;
    props.onEvent({ source: `tile:${props.coordinate.row}:${props.coordinate.col}`, intent: { type: 'select-tile', coordinate: props.coordinate } });
  });

  renderArtwork();
  render();
  return {
    element,
    get removed() { return removed; },
    update(nextProps) {
      const artworkChanged = props.tile.id !== nextProps.tile.id || props.tile.asset.url !== nextProps.tile.asset.url;
      props = nextProps;
      if (artworkChanged) renderArtwork();
      render();
    },
    beginRemoval,
    flashInvalid() {
      if (removed) return;
      element.classList.add('invalid');
      if (invalidTimer !== null) window.clearTimeout(invalidTimer);
      invalidTimer = window.setTimeout(() => element.classList.remove('invalid'), 220);
    },
    destroy() { if (invalidTimer !== null) window.clearTimeout(invalidTimer); element.remove(); },
  };
}
