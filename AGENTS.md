# Utsuri — Governance

Utsuri follows the design principle of *The Quiet Optical Frame*.

## Architecture

- Maintain one React 19 package in `packages/utsuri`. Import all components, hooks, and component types from `utsuri`. Use unprefixed names such as `Button` and `Card`. Use Base UI for interaction primitives and TanStack for tables, virtualization, forms, and charts.
- Keep theme generation and the pre-paint preferences script in the DOM-independent `utsuri/tokens` entry. Derive OKLCH ramps and accessible colors from `.itermcolors` palettes.
- Load `utsuri/styles.css` once per document, or `utsuri/no-reset.css` when the host owns the reset. Use the `utsuri.{reset,tokens,base,components,utilities}` cascade layers. Use `utsuri/shadow` to adopt styles inside a shadow root. Keep markup and selectors internal to components.
- Use `utsuri/optics` for the shared WebGL2 engine. Preserve Studio Specular optics, automatic binding via `enableOptics`, idle sleep at 0 FPS, and CSS fallback.
- Keep examples in the React catalog. Verify static and server rendering, hydration, client rendering, and navigation across documents when changing package boundaries.

## Hard Invariants

1. **Zero AI Slop**: No colored outer halos, rainbow iridescent foils, cursor-chasing neon borders, noisy surface patterns, or decorative eyebrow kickers.
2. **Affordance Honesty**:
   - `ambient` (static containers: Card, Frame, Stage): hover specular + soft leave decay only — **never** click ripples.
   - `interactive` (buttons, triggers, clickable controls): hover + press feedback + single click caustic wave.
   - `morph` (SegmentedControl, Tabs, Switch): SDF liquid-morph capsule / spring thumb.
3. **Asymmetric Optical Decay & Global State Contract**: Fast enter (`~110ms`), soft leave (`~240ms`), interruptible transitions; every interactive control must consistently honor `:disabled` / `[aria-disabled="true"]`, `:not(:disabled):hover` (under `@media (hover: hover)`), `:not(:disabled):active`, and `:focus-visible`.
4. **Zero Layout Shift**: Interactive state changes must never alter box dimensions.
5. **Polarity-Consistent Geometry**: Defaults to `device` (`prefers-color-scheme`) with `Gruvbox Medium Dark` (dark) and `Rosé Pine Dawn` (light). All color derivation runs in OKLCH with WCAG `>= 4.5:1` text contrast.
6. **Apache-2.0 License Purity**: Only `Apache-2.0`, `MIT`, `BSD`, `ISC`, `OFL-1.1`, or `CC0-1.0` dependencies are permitted. Embrace proven headless libraries (TanStack Table, Virtual, Form, Charts) rather than reinventing complex engines.
7. **Naming Discipline**: Use **Utsuri** for the brand, `utsuri` for the package, `ut-*` for internal classes, and `--ut-*` for CSS variables.
8. **Mandatory Visual & Behavioral Self-Verification**: After any UI, CSS, token, motion, or component change, agents MUST inspect the live rendered result and interactive behavior in a real browser (verifying computed geometry/styles, interactive states including hover corner alignment on sharp/asymmetric overlays and scrollable containers, and visual appearance) before delivering — build and typecheck alone are never sufficient.

## Language

All repository code, comments, documentation, commit messages, and PR text use **American English**.
