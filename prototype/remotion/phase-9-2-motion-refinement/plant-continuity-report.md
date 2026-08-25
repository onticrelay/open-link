# Phase 9.2 Plant Continuity Report

All plant transforms use unrounded JavaScript floating-point values. No `Math.round`, `floor`, `ceil`, pixel quantization, changing transform origins, CSS animations, random values, or duplicate legacy plant layers are present.

| Plant | Perceived primary cycle | Phase | Fixed pivot | Rotation amplitude | Translate amplitude | Continuous function |
|---|---:|---:|---|---:|---:|---|
| plant-1 | 6.25 s | 0.05 | 1600px 925px | ±1.01° | X ±3.50px, Y ±1.08px | 4th + 5th + 1st master-loop harmonics |
| plant-2 | 8.33 s | 0.29 | 329px 487px | ±0.67° | X ±3.78px, Y ±0.61px | 3rd + 4th + 1st master-loop harmonics |
| plant-3 | approx. 5.8–6.25 s | 0.56 | 109px 669px | ±1.29° | X ±2.84px, Y ±0.88px | 4th + 5th + 1st master-loop harmonics |
| plant-4 | approx. 8.33–9.0 s | 0.74 | 290px 53px | ±0.81° | X ±2.16px, Y ±1.49px | 3rd + 2nd + 1st master-loop harmonics |
| plant-5 | approx. 6.7–7.4 s | 0.91 | 50px 510px | ±0.95° | X ±2.97px, Y ±0.74px | 4th + 3rd + 1st master-loop harmonics |

The transform value is a weighted sum of continuous sine functions: 76% primary sway, 18% secondary response, and 6% broad drift. X motion uses a separate continuous mix so rotation and translation do not read as a rigid pendulum.

Frame 0 and frame 749 use normalized master-loop time 0 and 1. Because every component frequency is an integer harmonic of the 25-second loop, sine phase, value, direction, and first derivative are analytically identical at both frames. Therefore each plant's first and last transform is identical without a hidden reset frame or loop seam.

Continuity verification includes normal-speed playback and sequential-frame inspection around directional changes and frames 748→749→0.
