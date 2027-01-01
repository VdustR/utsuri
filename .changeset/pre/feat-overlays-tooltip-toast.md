---
"utsuri": patch
---

Improve overlay, tooltip, and toast ergonomics across `Tooltip`, `Dialog`, `Popover`, and `ToastViewport`:

- **`Tooltip`**: Attach directly to a single interactive element child via Base UI's `render` prop without creating nested `<button>` elements, preserve existing child `aria-label` attributes while filling icon-only accessible names, support optional `side` and `delay` props, and add a subtle resting surface and hairline cue for `.ut-btn[data-variant="ghost"]` under `@media (hover: none)`.
- **`ToastViewport` & `IncomingNotification`**: Add optional validated `tone` (`"info" | "success" | "warning" | "danger"`) and `action` (`{ label, onClick }`) fields with restrained semantic leading accents and icons while preserving the strict external-only notification contract.
- **`Dialog` & `Popover`**: Support cancelable boolean and async `Promise` `onConfirm` handlers with pending Confirm feedback and dismissal protection, add `footer?: React.ReactNode | null`, add `"warning"` to `DialogProps.triggerVariant`, switch `ResponsiveSurface` subparts to matching `BaseDrawer.*` primitives, render a centered `.ut-sheet-handle` grabber on bottom-sheet dialogs, and align `Popover` with `OverlayState` plus optional `title`, `showClose`, `side`, `align`, and trigger customization props.
