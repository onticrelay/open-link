# Phase 9.2 Ground Light Report

Only `gruond.png` (the existing hand-cut ground asset filename) and its alpha silhouette are affected. No full-screen filter, translation, rotation, scaling, or moving shadow texture is used.

The 25-second event follows the requested stages: baseline through 2.5s; rise to a held bright state at 5–6.5s; recovery by 9s; darker response peaking at 11.5s; recovery by 14s; softer second bright state at 17–19s; and return to the exact initial state at 25s.

- Brightness: 0.91–1.13
- Contrast: 0.965–1.075
- Saturation: 0.965–1.038
- Warm screen response: 0–0.15 opacity, masked by ground alpha
- Brown-gray multiply response: 0–0.075 opacity, masked by ground alpha

All event segments use sine in/out easing. Frame 0 and frame 749 share brightness, contrast, saturation, warm response, and shade response values exactly.
