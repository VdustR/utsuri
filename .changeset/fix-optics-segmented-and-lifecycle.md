---
"utsuri": patch
---

Fix `SegmentedControl` active morph pill visibility across light and dark themes by using `--ut-surface-sunken` for the track, deriving the WebGL2 morph pill fill from `--ut-surface-raised` with a polarity-safe ink rim, and painting the resting pill immediately on mount. Harden `utsuri/optics` with shader compile/link validation, `webglcontextlost`/`webglcontextrestored` CSS fallback recovery, ref-counted `attach()` and `enableOptics()`, cached corner radii with batched measure/draw passes, generic `[data-ut-defer-optics]` deferral, and removal of site-specific `.site-search-trigger` coupling.
