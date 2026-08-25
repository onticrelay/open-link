# Open-Link Android launcher icon source package

All adaptive-icon source canvases are 1080 × 1080 PNGs.

- `adaptive/open-link-icon-foreground.png` — RGBA foreground: orange tabby, single matching tile, two orange symbols, and the gold link.
- `adaptive/open-link-icon-background.png` — opaque cyan background only.
- `adaptive/open-link-icon-monochrome.png` — transparent, single-colour cat-and-tile silhouette for Android 13+ themed icon processing.
- `master/open-link-icon-master.png` — canonical flattened coloured reference: foreground composited over the adaptive background.

The master and adaptive source files deliberately contain **no launcher mask**. The artwork is padded so the eyes, muzzle, tile, two fruit symbols, and link sit within the adaptive safe region; the ears are the only secondary silhouette that reaches farther outward. The `previews/` files apply square, circle, rounded-square, and squircle masks only for inspection. `open-link-icon-preview-small.png` shows the master at 192, 96, 72, 48, and 36 px.

Downstream integration should use the adaptive foreground/background pair (and monochrome source where supported) to generate Android launcher resources. Do not use the previews, master, or these 1080 px source PNGs directly as density-specific raster launcher icons. The canonical visual reference is `master/open-link-icon-master.png`.
