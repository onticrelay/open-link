# Phase 9.3 Lamp Light Report

The current 1672×941 background was visually inspected before placement. Lamp centers are approximately `(865, 163)` and `(1636, 162)`.

Each lamp uses three strictly local, fixed SVG shapes:

1. Inner Warm Core: amber radial gradient, screen blend, opacity 0.18–0.39.
2. Outer Halo: amber radial gradient, screen blend, opacity 0.12–0.28, scale 0.94–1.08, blur 24–33px.
3. Nearby Surface Response: irregular local path over nearby ceiling/wood/equipment surfaces, soft-light blend, opacity 0.04–0.115.

The left lamp uses four closed master-loop pulses, an effective 6.25s period, and a 0.4s-equivalent phase. The right lamp uses three pulses, an effective 8.33s period, and a 2.1s-equivalent phase. Each is a distinct deterministic mixture of primary, secondary, and broad harmonics rather than a symmetric sine. The lamp bodies, shades, background pixels, masks, and coordinates never move.

No lamp mask reaches the cats, desserts, windows, blackboard text body, or full room. All harmonic frequencies are integer multiples of the 25-second master loop, so value and first derivative close seamlessly.
