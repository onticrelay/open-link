# Phase 9.3 Secondary Beam Report

The approved primary beam geometry was inspected first. It begins near `(132,106)` and travels roughly 43 degrees toward the center-left floor. Its component and parameters remain untouched.

The restored secondary beam begins in the upper-left window around `(70,79)`, follows the same general right/down light direction, and terminates before approximately `(676,535)`. It remains narrower, softer, and materially weaker than the primary beam, avoiding cats, desserts, the display case, and blackboard text.

Structure:

- Secondary Core: warm cream linear gradient clipped to the fixed beam path; base opacity 0.31 of its already-low gradient values.
- Soft Feather: broader blurred path at 0.044 base opacity.
- Very Weak Scattering: two clipped radial concentrations at 0.078 and 0.052 base opacity.

Animation uses three master-loop repeats, an effective 8.33s period close to the 7.9s target, and a 1.6s-equivalent phase offset. Opacity varies ±10%, feather scale ±6.5%, and internal concentration drifts no more than 3.6px. The path and mask never move. Integer harmonics make frame 0 and frame 749 identical in value and velocity.

No independent dust or glint system was added and global Dust parameters remain unchanged.
