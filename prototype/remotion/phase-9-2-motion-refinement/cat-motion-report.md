# Phase 9.2 Cat Motion Report

- Counter Cat: 9 breaths per 25 seconds, effective period 2.78 seconds; scale peak 1.013 × 1.037; vertical anchor compensation 1.48px; pivot remains `1103px 401px`.
- Basket Cat: 7 breaths per 25 seconds, effective period 3.57 seconds; scale peak 1.0105 × 1.030; vertical anchor compensation 0.92px; pivot remains `1152px 811px`.
- Counter phase is 0.04 cycles and Basket phase is 0.36 cycles. Their different frequency and phase prevent synchronized inhale/exhale.
- Each breath uses a 39–40% cosine-eased inhale, 5–5.5% short peak, and 54.5–56% cosine-eased exhale. Position, head, paws, ears, and tail are not animated independently.
- Both repeat counts divide the 25-second master loop exactly, so frames 0 and 749 close seamlessly.
