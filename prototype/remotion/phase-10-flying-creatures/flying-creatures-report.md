# Phase 10 — Ambient Flying Creatures

## Trajectory

- Butterfly A: 4–12 s, a three-section soft Bézier from the left window into the café sunlight, with an 8 px secondary vertical drift and gently varied progress rate.
- Butterfly B: 12.4–18.2 s, remains by the window plants, completes one 40 × 31 px loop, then exits toward the window without intersecting Butterfly A.
- Butterfly C: 20–25 s, a small distant exterior Bézier with a 5 px vertical drift.
- Bee A: 10.2–14.8 s, enters the indoor window plants, performs two compact figure-eight hovers at separate flowers, then leaves the plant area.
- Bee B: 17.1–21.2 s, visits the right-side plant once, performs one nervous local hover, and exits. On-screen time is 4.1 s.

## Playback FPS and frame order

All creatures use discrete PNG swaps with no interpolation. The ping-pong order is `1-2-3-4-5-6-5-4-3-2-1`.

| Creature | Playback | Opacity | Blur |
|---|---:|---:|---:|
| Butterfly A | 12 FPS | 100% | 0 px |
| Butterfly B | 13 FPS | 95% | 0.15 px |
| Butterfly C | 11 FPS | 90% | 0.35 px |
| Bee A | 18 FPS | 100% | 0 px |
| Bee B | 19 FPS | 96% | 0.12 px |

## Body stabilization

All 30 source PNGs were inspected at their full 256 × 256 resolution. Alpha bounds were measured independently for every frame. Body-weighted anchor measurements were then taken inside the central body region, excluding the changing wing extremities. Per-frame sub-pixel X/Y compensation tables are applied after frame selection and before flight-path positioning. The source PNG files are unmodified.

## Light response

Butterflies receive at most +6% brightness while their trajectories pass through the sunlight region, returning to normal outside it. There is no glow, bloom, or shadow.

## Timing and concurrency

The composition is 25 seconds at 30 FPS. It opens with four insect-free seconds. At most one butterfly and one bee are visible simultaneously; there are never three visible creatures.

## Layer order

The approved Phase 9.3 `FullLifeLightPreview` is imported without modification. Its background, outside atmosphere, ground light, primary atmosphere, secondary beam, lamps, plants, cats, dust, glints, and steam keep their exact existing relative order and parameters. Phase 10 adds one isolated, pointer-inert flying-creature layer above that frozen composition. No approved layer, mask, blend mode, asset path, or animation parameter was changed.
