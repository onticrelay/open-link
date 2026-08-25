# Open-Link SVG Button System v1

The one production button language for Open-Link: a clean rounded café-game control with a subtle painted highlight, bottom depth, and a text-first hierarchy. It intentionally avoids wood carving, leaves, metal parts, or separate PNG button art.

## Files

- `svg/button-base.svg`: scalable filled surface geometry using only `currentColor`.
- `svg/button-outline.svg`: scalable ghost/outline geometry using only `currentColor`.
- `css/button-tokens.css`: palette and geometry variables.
- `css/open-link-button.css`: size, theme, hover, pressed, disabled, focus, icon and label rules.
- `demo/button-showcase.html`: isolated QA/demo page; it does not alter the game layout or runtime.

Use an inline `<button class="ol-button ol-button--primary">` with live localized content. Apply one of `--primary`, `--secondary`, `--warning`, `--danger`, or `--ghost`, and `--small` / `--large` where needed. Do not create another button family.

The SVG button viewBox is `0 0 240 64`. It has no text, raster, fonts, filters, or external dependencies. Icons stay separate and use the existing 24×24 `currentColor` SVG icon library.
