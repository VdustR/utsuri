# utsuri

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
