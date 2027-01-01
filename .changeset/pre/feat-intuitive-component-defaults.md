---
"utsuri": patch
---

Align component defaults with user expectations across charts, buttons, and form controls:

- **`BarChart`**: Render filled vertical bars by default for single-series vertical charts (`variant?: "bar" | "stem"`, default `"bar"`), while keeping lollipop stems available via `variant="stem"`.
- **`CopyButton`**: Swap the visible label to localized `"Copied"` (or custom `copiedLabel`) on success using zero-layout-shift `<Swap>`, while keeping `aria-label`, focus, and geometry stable.
- **`TagInput`**: Show the Undo action button only when `canUndo` is true instead of rendering a disabled button on initial mount.
- **`Field` & `OTPField`**: Add explicit `reserveErrorSpace?: boolean` (default `false`) and remove `Object.hasOwn(rest, "error")` detection from `OTPField`, rendering error feedback when active or explicitly reserved.
- **`MetricTile`, `ChartStreamBar` & `RollingNumber`**: Add `trendPolarity` (`"higher-is-better" | "lower-is-better"`) and `deltaTone` to `MetricTile`, unify `ChartStreamBar` into a single zero-shift toggle CTA (`Pause` / `Resume` / `Jump to Live (+N)`), and widen `.ut-rolling-digit` headroom with a tighter edge fade mask to prevent spring overshoot clipping.
