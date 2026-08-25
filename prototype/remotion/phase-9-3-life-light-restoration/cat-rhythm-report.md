# Phase 9.3 Cat Rhythm Report

Phase 9.2 scale amplitudes, pivots, and anchor compensation are unchanged.

| Cat | Final period | Master repeats | Phase at frame 0 | Inhale | Peak hold | Exhale | Pivot | Scale peak | Y compensation |
|---|---:|---:|---:|---:|---:|---:|---|---|---:|
| Counter | 2.78s | 9 | 0.620 | 38% | 5% | 57% | 1103px 401px | 1.013 × 1.037 | -1.48px |
| Basket | 3.57s | 7 | 0.245 | 43% | 6.5% | 50.5% | 1152px 811px | 1.0105 × 1.030 | -0.92px |

The first Counter peak occurs at approximately 2.11s and the first Basket peak at approximately 0.66s, producing a peak offset of approximately 1.45s. Subsequent peaks cannot remain synchronized because the frequencies are 9 and 7 breaths per master loop. Both waveforms use different inhale/hold/exhale proportions and cosine-eased segment boundaries.

| Time | Counter phase | Counter stage | Basket phase | Basket stage |
|---:|---:|---|---:|---|
| 0s | 0.620 | exhale | 0.245 | inhale |
| 1s | 0.980 | late exhale | 0.525 | early exhale |
| 2s | 0.340 | late inhale | 0.805 | exhale |
| 3s | 0.700 | exhale | 0.085 | inhale |
| 4s | 0.060 | early inhale | 0.365 | late inhale |
| 5s | 0.420 | peak hold | 0.645 | exhale |

At 4s both are technically within inhale segments, but Counter is near its minimum while Basket is close to its peak, so their visible direction and body state remain clearly staggered. Frame 0 and frame 749 are identical because both use integer master-loop repeat counts.
