# Platform UI Baseline

Status: **DESKTOP PRESENTATION FROZEN / TABLET PRESENTATION FROZEN / ANDROID PORTRAIT GEOMETRY FROZEN**, accepted 2026-08-14.

This document is the rollback contract for Android Portrait development. Desktop and Tablet presentation may change only when a later task explicitly unlocks the relevant contract.

## Desktop Frozen Contract

- Selection: a fine pointer or hover-capable environment resolves to `desktop`.
- Stage: `desktop-fill`; the app fills the viewport without a whole-application transform, a secondary constrained viewport, or 1280×720 letterboxing.
- HUD: large-screen HUD, attached directly to the viewport top; phone HUD hidden.
- Board: 8 logical rows × 15 logical columns (120 presentation cells) with a maximum population of 96 active tiles. Empty presentation cells provide mask flexibility without changing four-copy tile semantics or difficulty.
- Tile strategy: one geometry calculation fits square tiles against the stable board zone, both axes, and a 108 CSS-pixel ceiling. The minimum supported Desktop target is 1366×768; rendered tiles must remain approximately 58 physical pixels or larger (68.9 px at freeze validation).
- Tile-gap policy: Desktop uses a compact 3 logical-pixel grid gap; Tablet and Android retain their independent spacing.
- Board zone: stable across dense, sparse, and irregular masks. Empty cells remain part of the grid; occupied-cell bounds never collapse or re-center the container.
- Toolbar: Desktop three-button presentation remains substantial and is bottom-docked with zero visual viewport margin. Its frozen logical dock height is 72px, with proportionally compacted 63px buttons and unchanged artwork/semantics; controls and badges remain fully inside the viewport.
- Dialogs: approved large-screen Start, Pause, Settings, Victory, and Failure artwork, typography, and composition.
- Validated resolutions: 1920×1080, 1440×900, and 1366×768.

## Tablet Frozen Contract

- Selection: touch-first/coarse-pointer landscape devices with a short side above 600 px and at most 900 px resolve to `tablet`.
- Stage: `adaptive-virtual`.
- Board: 6 logical rows × 8 logical columns, maximum population 48.
- Interaction: touch-oriented tiles and large targets.
- HUD: large-screen Desktop/Tablet family; Android phone HUD hidden.
- Toolbar: large-screen three-button presentation appropriate for touch.
- Dialogs: existing large-screen Pause and Settings composition.
- Validated representative resolution: touch-capable 1024×768 landscape.

## Android Isolation Contract

- Touch-first portrait phones with a short side at most 600 px resolve to `mobile` and use `mobile-fullscreen`.
- Portrait gameplay keeps the approved Candidate C five-column width model. Constrained safe stages use 5×9 (45 logical coordinates / 44 current paired tiles); sufficiently tall safe stages use 5×10 (50 logical coordinates). Empty mask cells retain their coordinates and are never repacked.
- The board may intentionally be wider than the HUD. Candidate C width behavior, gap behavior, safe margins, HUD placement, toolbar placement, touch targets, and safe-area handling are frozen.
- Constrained-height Android portrait retains 5×9 while only secondary chrome compacts: HUD 56 px, toolbar dock 66 px (52 px visual face), 64 px visual toolbar buttons, 22 px icons, and 11 px labels. The toolbar may use lower safe-stage space without entering the gesture inset.
- Sufficient-height Android portrait resolves to 5×10 with a 64 px HUD, a 3 px row gap, and the unchanged 5 px column gap. Roomy safe stages may lift the HUD toward—but never into—the safe top inset. This is capability routing from live safe geometry, not device, manufacturer, API, resolution, or DPR detection.

> Future Android Phone Portrait development must not modify Desktop or Tablet presentation behavior unless a separate cross-platform change is intentionally approved.

> Shared gameplay logic may remain shared, but platform presentation/layout rules must remain explicitly scoped.

## Android Phone Responsive Baseline

- Open-Link follows normal Android responsive/adaptive principles: Android phone presentation responds to the available logical window, density-derived safe insets, and aspect ratio, never to a phone brand or model.
- Physical resolution is a validation dimension, not a CSS breakpoint. Do not add 1080p/1440p, device-model, or fixed-density layout rules.
- The required logical portrait matrix is 360×720, 360×800, 375×812, 390×844, 412×915, and 432×960. It verifies composition, localization, containment, board/HUD geometry, Settings controls, and effective touch targets.
- Major Android UI changes require FHD+ native validation. Android release-candidate/freeze decisions also require representative QHD+/2K native validation with realistic density. Record physical resolution → density → WebView CSS viewport, insets, cutout state, gesture navigation, and immersive state.
- Check safe areas, cutouts, gesture navigation, immersive restoration, EN and zh-CN on native Android. Synthetic browser viewports complement but never replace native WebView evidence.
- Desktop and Tablet remain isolated. Any device-specific CSS exception needs explicit justification and a separate approval.

## Presentation Ownership

### Shared gameplay and reusable UI

- `src/core/`: board construction, matching, pathfinding, selection, and result evaluation.
- `src/levels/`, `src/config/`, and `src/themes/`: stage definitions, progression inputs, masks, and shared assets.
- `src/main.ts`: shared session orchestration and the boundary that selects a presentation profile. Platform-specific geometry must enter through profile/layout helpers rather than fork gameplay semantics.
- `src/ui/board.ts`, `src/ui/tile.ts`, `src/ui/menus.ts`, `src/ui/hud.ts`, and `src/ui/toolbar.ts`: reusable presentation primitives whose geometry is owned by profile-scoped rules.

### Frozen Desktop owners

- `src/ui/device-gameplay-profile.ts`: Desktop profile contract and maximum active population.
- `src/ui/board-layout.ts`: frozen 8×15 Desktop presentation grid.
- `src/ui/virtual-stage-layout.ts`: `desktop-fill` stage geometry.
- `src/styles.css`: rules scoped by `#app[data-device-profile="desktop"]`, plus shared large-screen HUD/dialog primitives used by Desktop.
- `src/main.ts`: Desktop board-zone solver and `desktop-fill` selection.

### Frozen Tablet owners

- `src/ui/device-gameplay-profile.ts` and `src/ui/board-layout.ts`: 6×8 Tablet contract.
- `src/ui/virtual-stage-layout.ts`: `adaptive-virtual` stage geometry.
- `src/styles.css`: rules scoped by `#app[data-device-profile="tablet"]` and shared large-screen controls/dialogs.

### Android Portrait owners

- `android/app/src/main/AndroidManifest.xml`: portrait orientation contract.
- `android/app/src/main/java/com/openlink/game/MainActivity.java`: WebView, edge-to-edge insets, lifecycle, and Android bridge behavior.
- `src/platform/android-runtime.ts`: runtime metrics and safe-area bridge.
- `src/ui/mobile-responsive-layout.ts`: geometry-driven phone layout variables.
- `src/ui/device-gameplay-profile.ts`, `src/ui/board-layout.ts`, and `src/main.ts`: Candidate C Android portrait 5×9 / 44-tile presentation selection and responsive safe-stage board sizing. `src/main.ts` applies compact chrome only to constrained Android portrait safe heights.
- `src/styles.css`: Android rules must remain under `html[data-runtime="android-app"] #app[data-device-profile="mobile"]` wherever Android-specific behavior is intended. Generic historical `mobile` rules require review before extension.

## Legacy Mobile Technical Debt

Phase 19/20 rules in `src/styles.css` mix generic `data-device-profile="mobile"` presentation with later Android-runtime overrides. They currently preserve the Phase 21 portrait gameplay, but future work must avoid adding compensating global overrides. When a conflict is encountered, move ownership into an explicit Android-runtime/profile rule or a geometry variable from `mobile-responsive-layout.ts`; do not alter the frozen Desktop or Tablet selectors.

## Frozen Android Portrait Contract (Phase 23.16)

Android portrait geometry is frozen. The phone HUD reuses the shared `hud-frame.svg`, `stage-pill.svg`, `progress-panel.svg`, `progress-track.svg`, and `progress-fill.svg` assets through Android-runtime/profile-scoped CSS; Desktop and Tablet remain unchanged. Developer tooling is excluded from normal production bundles and may be enabled only by the development server or the explicit visual-test build flag.

| Viewport class | Native validation viewport | Canvas / occupancy | Tile reference | Chrome |
| --- | --- | --- | --- | --- |
| Constrained-height phone | 360×640 CSS, DPR 2 | 5×9 / 44 current max | ~47.77 CSS px | Compact Android chrome; lower toolbar placement |
| Sufficient-height phone | 412×915 CSS | 5×10 / 50 logical cells | 62.76 CSS px | 64 px compacted HUD; standard toolbar |
| Roomy safe-height phone | 448×997 CSS | 5×10 / 50 logical cells | 69.41 CSS px | 64 px HUD lifted toward safe top; standard toolbar |

The 5×10 canvas is a presentation capacity, not a required immediate 50-tile stage. The established four-copies-per-icon generator remains intact in Phase 23.16, so current generated occupancy is normalized to multiples of four (up to 48) until a separately approved pair-distribution change. The constrained-height board remains 5×9 and retains the Candidate C horizontal model. Evidence is retained under `artifacts/phase-23-16-android-5x10-production-adoption/`.

### Development-only visual QA controls

- The persistent developer panel is compiled only when the build-time flag `VITE_OPEN_LINK_DEV_TOOLS=1` is supplied. It is absent from a normal production bundle; URL parameters and local storage cannot enable it at runtime.
- On Android phone QA builds, tap the bug toggle to expose Force Victory, Force Failure, Pause, Settings, Resume, and existing stage jump/reset controls. These actions reuse normal game state transitions; they do not ship in player UI.
- Phase 23.15 study controls are retired. The developer panel remains available only in development/explicit QA builds for state access, not geometry selection.

## Future Presentation Principle

Desktop, Tablet, and Android Phone may share game logic, tile assets, gameplay state, progression, localization, audio, and suitable reusable UI primitives. They must not depend on one universal presentation geometry. Prefer explicit Desktop, Tablet, and Android Phone presentation ownership over accumulating cross-platform CSS overrides.
