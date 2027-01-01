# utsuri

## 0.0.1-beta.8

### Patch Changes

- 92e6e06: Add first-class theme management via `createThemeStore()` in `utsuri/tokens` and `<ThemeProvider>` / `useTheme()` in `utsuri`, sharing the canonical `utsuri-preferences` schema with `preferencesScript()`. Fix the asymmetric `pairId === "default"` migration branch in `preferencesScript()` for both dark and light modes, and skip `document.startViewTransition` in `applyThemeWithTransition()` when targeting non-root elements. Standardize root `className`, `style`, and React 19 `ref` passthrough across public components (including `VirtualList` React 19 `ref` alongside backward-compatible `listRef`). Copy CSS stylesheets into `dist/css/` and drop `src/` from the published npm tarball, reducing compressed package size by ~36%.
- 9c19a7f: Align component defaults with user expectations across charts, buttons, and form controls:
  
  - **`BarChart`**: Render filled vertical bars by default for single-series vertical charts (`variant?: "bar" | "stem"`, default `"bar"`), while keeping lollipop stems available via `variant="stem"`.
  - **`CopyButton`**: Swap the visible label to localized `"Copied"` (or custom `copiedLabel`) on success using zero-layout-shift `<Swap>`, while keeping `aria-label`, focus, and geometry stable.
  - **`TagInput`**: Show the Undo action button only when `canUndo` is true instead of rendering a disabled button on initial mount.
  - **`Field` & `OTPField`**: Add explicit `reserveErrorSpace?: boolean` (default `false`) and remove `Object.hasOwn(rest, "error")` detection from `OTPField`, rendering error feedback when active or explicitly reserved.
  - **`MetricTile`, `ChartStreamBar` & `RollingNumber`**: Add `trendPolarity` (`"higher-is-better" | "lower-is-better"`) and `deltaTone` to `MetricTile`, unify `ChartStreamBar` into a single zero-shift toggle CTA (`Pause` / `Resume` / `Jump to Live (+N)`), and widen `.ut-rolling-digit` headroom with a tighter edge fade mask to prevent spring overshoot clipping.
- 0fb2272: Improve overlay, tooltip, and toast ergonomics across `Tooltip`, `Dialog`, `Popover`, and `ToastViewport`:
  
  - **`Tooltip`**: Attach directly to a single interactive element child via Base UI's `render` prop without creating nested `<button>` elements, preserve existing child `aria-label` attributes while filling icon-only accessible names, support optional `side` and `delay` props, and add a subtle resting surface and hairline cue for `.ut-btn[data-variant="ghost"]` under `@media (hover: none)`.
  - **`ToastViewport` & `IncomingNotification`**: Add optional validated `tone` (`"info" | "success" | "warning" | "danger"`) and `action` (`{ label, onClick }`) fields with restrained semantic leading accents and icons while preserving the strict external-only notification contract.
  - **`Dialog` & `Popover`**: Support cancelable boolean and async `Promise` `onConfirm` handlers with pending Confirm feedback and dismissal protection, add `footer?: React.ReactNode | null`, add `"warning"` to `DialogProps.triggerVariant`, switch `ResponsiveSurface` subparts to matching `BaseDrawer.*` primitives, render a centered `.ut-sheet-handle` grabber on bottom-sheet dialogs, and align `Popover` with `OverlayState` plus optional `title`, `showClose`, `side`, `align`, and trigger customization props.
- 9a4f588: Add missing foundational primitives and DataTable production features:
  
  - Export `Textarea`, `IconButton`, `Kbd`, `Code`, `Spinner`, `Stepper`, and `DatePicker`, plus `Avatar` `status` / `statusLabel` presence indicators.
  - Add `accept` MIME/extension filtering and localized `typeError` feedback to `FileDropZone` and `UploadQueue`.
  - Add controlled/manual sorting, filtering, and pagination (`totalRows`), multi-column `pinnedColumns`, `loading` skeleton rows, `columnToggle` visibility popover, and keyboard-accessible `onRowClick` row activation to `DataTable`.
- 0278509: Scope reduced-motion and `[hidden]` rules in `utsuri/no-reset.css` (`utilities.css`) to Utsuri selectors so host-page transitions, animations, and `[hidden]` overrides are never clobbered by layered `!important` rules. Move global `[hidden]` and universal reduced-motion resets to `reset.css` and `SHADOW_HOST_BASELINE` in `utsuri/shadow`, declare the explicit `@layer` order header across `styles.css`, `no-reset.css`, and `shadow`, move `dialog.ut-native-dialog` into `components.css`, deduplicate `.ut-fieldset`, and add `[popover]` reset styles to `utsuri/shadow`.
- 372cdee: Fix `SegmentedControl` active morph pill visibility across light and dark themes by using `--ut-surface-sunken` for the track, deriving the WebGL2 morph pill fill from `--ut-surface-raised` with a polarity-safe ink rim, and painting the resting pill immediately on mount. Harden `utsuri/optics` with shader compile/link validation, `webglcontextlost`/`webglcontextrestored` CSS fallback recovery, ref-counted `attach()` and `enableOptics()`, cached corner radii with batched measure/draw passes, generic `[data-ut-defer-optics]` deferral, and removal of site-specific `.site-search-trigger` coupling.
- a8d4a20: Fix React 19 `ref` clobbering and dropping across `Button`, `ButtonGroup`, `Card`, `SizeMorph`, `SidebarShell`, and `PasswordInput` using a cleanup-aware `mergeRefs` helper. Fix core component, accessibility/RTL, escaping, localization, and hook lifecycle bugs: render all 8 `ChartTone` values in `ScatterChart`, migrate physical `left`/`right` CSS rules to logical properties for RTL (`Slider` indicator, `SidebarShell` pane, `Thinking` disclosure, `Avatar` status, `ToastViewport`, vertical `Divider`) plus optical `.ut-flow-back` alignment and `.ut-color-picker-label` wrapping, escape `&`/`"`/`<`/`>` and validate size/name in `renderIconSvg`, localize `DataTable` Clear selection button and chart axis/comparison strings, eliminate SSR `useLayoutEffect` warnings and render-time ref mutations in `Input`/`FlowView`, cancel pending timeouts and stop listener churn in `useFormReset`, stabilize `useRetryableBatch.retry`, observe appended children in `useScrollContinuity`, and drop the redundant synchronous subscriber callback in `createLiveSeries`.
- 3898b6e: Replace the 48px `backdrop-filter` scroll-edge blur inside dialogs and form-bearing overlays (`utilities.css`) with a shallow 16px pure-gradient fade (`backdrop-filter: none`) so active form inputs inside bottom-sheet and modal dialogs stay sharp and legible while preserving scroll-edge glass on bounded inner scroll lists and sticky page headers.

## 0.0.1-beta.7

### Patch Changes

- ffb1e6e: Add the pieces a sign-in flow needs.
  
  FlowView shows one step of a task at a time. It animates in the direction of travel, moves focus to the new step and returns it on the way back. PasswordInput adds a reveal button that keeps the caret in place and hides the value again when the form is submitted.
  
  OTPField accepts `description`, `error` and `autoComplete`. Include `error` from the start to reserve its line. Field announces errors that arrive while the control already has focus, and it now shows `error` when you set `invalid`. An input inside an input group shows the danger border when `aria-invalid` is true.
  
  New icons: `device-mobile`, `envelope-simple`, `eye`, `eye-slash`, `fingerprint`, `password` and `user-circle`.

## 0.0.1-beta.6

### Patch Changes

- 1cf110c: Improve reading rhythm and keep labels intact across languages.
  
  Titles have tighter leading. Headings in prose sit closer to the text they introduce, and turning on optics no longer moves the first one. Callout text keeps a readable line length. Inline code uses the monospace token. In browsers that support `calc-size()`, badges and tags no longer split a short word in a crowded row.
  
  The default text size follows the browser's font preference and stays 15px at the default setting. Chinese, Japanese and Korean titles use looser leading without negative tracking when `lang` is set. Arabic, Persian, Hebrew and Urdu text uses system fonts. To adjust these defaults, set `--ut-leading-title`, `--ut-tracking-title` or `--ut-measure`.
  
  SizeMorph follows its content after a font finishes loading or the text size changes. It wraps when the container is too narrow.
  
  RollingNumber and MetricTile keep digits visible with custom line spacing and expose the value as text to assistive technology. If a test finds RollingNumber by `aria-label`, read its text instead.
  
  OTPField and the ColorPicker hex value read from left to right in right-to-left layouts. Long labels wrap in MetricTile, GaugeChart, Divider and navigation headings. Selection rails in Select and menus move to the right edge in right-to-left layouts.

## 0.0.1-beta.5

### Patch Changes

- bc111e1: Dialog now adapts to its available space. Omit presentation for automatic layout or set presentation="center" to retain the previous layout. Use "sheet" or "fullscreen" to fix the layout for a specific task. AlertDialog stays centered.

## 0.0.1-beta.4

### Patch Changes

- 1642e79: Keep copy labels and nearby controls stable during clipboard writes. A check confirms success, and a warning keeps errors available for retry. No migration is required.

## 0.0.1-beta.3

### Patch Changes

- 71726f9: Keep scroll edge blur aligned with the viewport for padded content. For custom vertical scroll frames, move padding from `.ut-scroll-y` to a single `.ut-scroll-content` child around the rows. Keep the height limit on the scroller. Unpadded lists need no changes.

## 0.0.1-beta.2

### Patch Changes

- 97ddfbe: Keep inline menu and option surfaces in the page scroll flow. DropdownMenu, ContextMenu, Menubar, NavigationMenu, Select, Combobox, and Autocomplete still constrain their popups automatically. If you reuse internal menu styles for a custom popup, set `data-scroll-boundary="contain"` on its scroll container to retain the height limit and scroll isolation.
  
  Mounting a control no longer writes optics preferences to the host document. Explicit engine settings still apply to the root, and segmented controls follow their own canvas availability.
- fc69353: Skeleton shimmer, streaming cursors and live indicators settle after two cycles. Set `--ut-status-iterations: 0` on a local container to skip these cues. Reduced motion and forced colors keep the indicators static.

## 0.0.1-beta.1

### Patch Changes

- b017920: Preserve accessible names for Progress, Meter, and CheckboxGroup before hydration. Keep breadcrumb separators with their destinations, include the full default theme in CSS, and improve contrast on solid buttons. No API changes are required.
  
  Keep keyboard focus visible below sticky page headers and inside horizontally scrolled data tables. Measure virtual rows as their content wraps so keyboard navigation retains focus.
  
  Use shared text sizes for controls, labels and metrics. Keep nested monospace text at least as large as the caption role. Allow for reflow in dense menus and tables.
  
  Use a single border on elevated surfaces and a solid modal backdrop with reduced transparency or forced colors. If a custom panel relied on the perimeter in `--ut-shadow-sm`, `--ut-shadow-md` or `--ut-shadow-lg`, give it an explicit border.
  
  Keep the layout size of progress and meter fills and switch thumbs fixed during updates. Move the loading highlight in the reading direction and stop it under reduced motion or forced colors.
  
  Use system colors for selected controls and visible loading placeholders in forced colors.
  
  Set the optional Checkbox prop `indeterminate` to show a partial selection. Keep deriving `checked` from whether all items are selected. The change callback still receives a boolean.
  
  Let toolbar groups shrink to the available width before their controls wrap on narrow screens.
  
  Use the subtle text color for field placeholders at full opacity. Show hover feedback on partial and checked checkboxes.
  
  Include the first position in multi-cell verification code labels. Localize the number field role description alongside its step buttons.
  
  Keep tag and file errors in the current language when the locale changes. Enforce file count and size limits even when custom error messages are blank.
  
  When a focused upload action disappears on completion, move keyboard focus to Remove for that file. Leave focus alone if the user has moved on.
  
  Keep Progress and Meter anchored to the leading edge when text direction changes. Only value updates animate the fill.
  
  Use `inspectContrast(theme, "AAA")` or `inspectContrast(theme, "AA")` from `utsuri/tokens` to check normal text on solid token pairs. Each suggestion previews one pair independently and leaves the source palette unchanged.
  
  Use the theme text color for avatar initials on tinted fills. Give funnel and treemap labels a contrasting stroke over the plotted marks.
  
  Use `contrastInk(rgb)` from `utsuri/tokens` to choose black or white text for swatches. Increase contrast for switch thumbs, slider outlines and checkbox and radio boundaries.
  
  Keep the original solid fills and choose black or white labels for contrast. Imported themes retain their XML in `ThemeSource.iterm` for export. Charts use available ANSI colors without adding saturation to grayscale themes.
  
  Use Node.js 22 or later for server rendering. Update the upload queue to p-queue 10 and virtual scrolling to TanStack React Virtual 3.15.2. Include palette references and notices in the archive.

## 0.0.1-beta.0

### Patch Changes

- Introduce Utsuri for React 19 with adaptive themes, accessible controls and optional WebGL optics.
