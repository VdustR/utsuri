# Utsuri — Design Specification

> The Quiet Optical Frame

## Correct by default

Rich interfaces should take little code to use. A developer who knows the content and the intended action should be able to build the common case from the first example. Treat every new required prop, wrapper, provider, hook and pair of synchronized values as a cost.

1. **Start with the smallest useful interaction.** Accept content, accessible names, destinations, stable identity and real application effects. Own keyboard handling, focus, state feedback, indicator space, optics and motion inside the component. Avoid decisions the component can derive from its role.
2. **Keep local state local.** Use the [React input conventions](https://react.dev/reference/react-dom/components/input) for initial values. Offer a callback for observation. Control a value only when another part of the application needs to drive it. A trigger can own an overlay. Let the application coordinate multiple entry points.
3. **Make complexity optional.** Start charts with data, tables with rows and columns, and a form with named controls. Introduce streaming, virtualization or cross-view state when the example actually needs them. Keep accessible labels, explicit destructive actions, transport and error recovery visible.
4. **Review the first example as an API contract.** Compile the catalog, render with defaults, exercise keyboard and pointer changes, then verify submission, canceled reset and reset for form controls. Test external updates separately. Reject a new primary example that mirrors internal state or depends on private styling. Discuss removals and incompatible changes before replacing an existing public pattern.

The catalog test checks actual examples. The defaults fixture tests interaction and form results. Reviewers decide which choices require product knowledge. No extra consumer configuration is required to satisfy these checks.

### Make the simplest example work in common situations

Let people choose a component by what they want to do. The component should handle available space, input methods and accessibility by default. Reserve overrides for decisions that require product knowledge. If callers need to memorize when to switch components or repeat a breakpoint, move that decision into the component.

For example, Dialog measures its viewport or containing panel. Below 480 CSS pixels of height it fills the space. Otherwise, below 600 pixels of width it opens as a bottom sheet. Short content fits naturally. Longer content starts halfway up and offers both dragging and a button to change height. In wider spaces the dialog centers. Keep the same controls mounted through these changes. AlertDialog stays centered for explicit decisions.

### One source for each decision

- **Changing labels.** Write each finite set of strings once. Give `Swap` a state key and a label map. The same map determines visible text and reserved space. Keep only the current value in the accessibility tree. For unpredictable text, allow wrapping and use `reserve` only for safe representative strings. Keep icons and rich content in children. Never render extra controls for measurement.
- **Live charts.** Pass the state returned by `useLiveSeries` directly to `ChartStreamBar`. The toolbar reads the existing stream and issues its commands without subscribing again. A simple chart needs only data.
- **Choosing a value.** Use `Select` for a list with keyboard typeahead. Use `Combobox` when people should be able to filter a list by typing. Only listed values can be committed. Use `Autocomplete` for free text. The choice is explicit and remains stable as options change.

Review with the catalog compiler, public API checks and browser tests. Verify every label at rest and during interruption, narrow widths, reduced motion, pause and resume, keyboard selection, IME composition, dismissal, focus return and form reset. Reject duplicated label lists, application-side stream adapters and search switches on choice controls.

### Link and navigation affordance

Use a native anchor for a destination and a button for an action. Keep the URL, keyboard activation, context menu and modifier clicks native. Name the destination in the link text. The [GOV.UK link guidance](https://design-system.service.gov.uk/styles/links/) and [WCAG G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183) inform our stricter default. Text contrast against the surface does not guarantee contrast against nearby words.

- Keep inline links underlined at rest in every theme. Thicken the line on hover, show the shared focus outline for keyboard input and double the line on press. Keep visited links recognizable with the same styling. Never track history for styling.
- Only a component with another visible cue (a control boundary, a linked card, a breadcrumb trail or a dedicated navigation region) owns an exception. Never remove decoration at a call site. Mark the current page once per related set with `aria-current="page"` and a persistent shape or text cue. Press feedback must preserve that cue. A linked card must have a visible destination cue and no nested controls.
- Omit unavailable destinations or use plain text. For a conditional destination use `Link disabled`. Render an inert link placeholder without a URL, handlers or tab stop. [ARIA in HTML](https://www.w3.org/TR/html-aria/) explains the conflict between a live href and disabled semantics. Use a native disabled button for unavailable actions.
- Review every destination in context for clear wording and competing targets. Verify computed decoration across catalog pages, unchanged geometry during hover, focus and press, keyboard and touch activation, disabled semantics, forced colors and RTL. Check isolated styles without restyling the host.

## 1. Package structure

`utsuri` exports every component. Themes, styles, icons, optics and chart calculations are implementation modules in the same package. Import the stylesheet at the app boundary. Server-side palette generation can use the DOM-free tokens subpath without loading React.

See [styling and rendering](STYLING.md) for the StyleX evaluation and rendering constraints.

## 2. Typography

Use `--ut-font-display` (Shippori Mincho) for editorial hierarchy, `--ut-font-sans` (ChillDINGothic) for UI and reading text, and `--ut-font-mono` (Victor Mono) with tabular numerals for code and numeric readouts. Choose wrapping by the role of the text.

These names are preferences. The package never downloads a font. In an application, a reader sees each design font only when it is installed on their device and the browser allows access to it. Other readers get the next available system font, such as Songti TC, PingFang TC or Menlo on macOS. An application that needs a specific face should load it and set the matching token. Review a change with both the local fonts and the fallbacks, because the author's device can hide a difference in width or weight.

The website serves its own [Shippori Mincho subset](apps/site/src/fonts/README.md) for headings. The Latin subset is embedded in the stylesheet so that a heading never changes lines after it appears. Body text and code still use local fonts.

| Role | Default | Examples |
| --- | --- | --- |
| Short headings | `balance` distributes text across lines of similar length. | Headings, `.ut-display`, dialog and popover titles, accordion triggers, toast titles |
| Reading text | `pretty` lets the browser improve paragraph endings. | Paragraphs, prose lists, field hints and errors, descriptions, tooltips, completed messages |
| Controls and live data | `auto` keeps the browser's normal line selection. | Inputs, streamed replies, table data, numeric readouts, code and single-line controls |

The [base styles](packages/utsuri/src/css/base.css) and [component styles](packages/utsuri/src/css/components.css) set [`text-wrap-style`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-wrap-style) independently of whitespace and wrapping mode. The browser keeps explicit line breaks, preformatted code, ellipsis and `nowrap`. Results depend on the browser, language, font and available width. Browsers without support retain normal wrapping. No script measures text in components.

The full stylesheet applies defaults to semantic HTML. The no-reset and Shadow DOM entries scope defaults to Utsuri components and content containers such as `.ut-prose` and `.ut-slide-frame`. Components own their line selection even when loaded without utilities. Dialog, drawer, and popover descriptions use `.ut-description` in React. A message (`.ut-msg-text` or `.ut-chat-bubble`) uses normal wrapping while `aria-busy="true"` and returns to `pretty` when the stream finishes. Only custom overrides need [utilities](packages/utsuri/src/css/utilities.css) such as `.ut-wrap-balance`, `.ut-wrap-pretty` or `.ut-wrap-auto` to the block that lays out the lines. Each wrapping utility permits emergency breaks inside long URLs and identifiers when wrapping is enabled. A color utility such as `.ut-muted` alone does not imply a text role.

### Type roles for components

[Carbon](https://carbondesignsystem.com/elements/typography/type-sets/) separates productive UI from expressive editorial content. [Radix Themes](https://www.radix-ui.com/themes/docs/theme/typography) evaluates size, leading and tracking together. Utsuri uses a small scale for repeated UI tasks. Keep the editorial display face for hierarchy and preserve each control's line box, including multiline labels and CJK fallback fonts.

| Token | At the default 15px root | Choose it for |
| --- | ---: | --- |
| `--ut-type-caption` | 12px | Hints, errors, menu shortcuts and compact metadata |
| `--ut-type-label` | 13px | Field labels, navigation, pagination and table cells |
| `--ut-type-body` | 14px | Chat messages and tree rows |
| `--ut-type-control` | 15px | Command input and popover headings |
| `--ut-type-title` | 18px | Dialog titles and emphasized values |
| `--ut-type-metric` | 23px | Primary numeric readouts |

Titles use `--ut-leading-title` and `--ut-tracking-title`. Chinese, Japanese and Korean titles get more leading and no negative tracking wherever `lang` is set. Title lines round to whole pixels because a fractional scroll range can absorb the first wheel step at a boundary. Reading text stops at `--ut-measure`. Tables, examples and code can use the full width. Leave more space above a heading than below it.

The default root size is 93.75%, which is 15px at the browser default. It follows a reader's larger font preference. Inline code, `kbd`, `samp` and `pre` use the monospace token at 0.9em with the caption size as a floor. Mixed Chinese and Latin text uses [`text-autospace`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-autospace) where supported. Code and inputs opt out. Arabic, Persian, Hebrew and Urdu use system fonts because ChillDINGothic draws their brackets backwards.

Prefer inherited text for controls that follow their host. When a distinct role is needed, reference the token directly. Keep compact metadata readable by shortening the label or allowing wrapping before reducing its size. The monospace utility scales with its parent but stops at the caption size. At the default root, two nested 84% reductions would otherwise turn a 13px label into 9.17px text.

The catalog checks the computed size of rendered HTML text in every live demo in both desktop themes and at mobile width. The 0.8rem floor is a product decision. SVG chart labels use a separate coordinate system. Prose and slide canvases retain their own reading sizes. Review a role change with long labels, numeric readouts, keyboard focus and fallback fonts. Check line breaks, adjacent icon centers and clipping before replacing a visual reference.

## 3. Spatial Grid & Automatic Concentric Radii

- **4px base grid**: `4, 8, 12, 16, 24, 32, 48px` (`--ut-space-1` .. `--ut-space-7`).
- **Concentric radii**. SegmentedControl, the swatch side of ColorPicker and `.ut-concentric` add the padding and border to the inner radius. Use `data-bordered` for a framed well. Flush menu and select rows keep square edges.
- **Wide-padding containers** (`Card`, `Dialog`) use `--ut-radius-lg: 14px` with inner controls at `--ut-radius-sm: 6px` to avoid clamping to `0px`.

### Content resilience

Assign every new text slot an owner before styling it. The component owns reflow. A consumer supplies content and the surrounding language and direction. A content change may grow a row. Toggling its state with the same content must keep its footprint.

| Content | Default behavior | Review |
| --- | --- | --- |
| Titles, descriptions, errors, action names, tags and choices | Allow natural wrapping, then break a long token with [overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap). Use a minimum height and shrinkable text tracks. | Read the entire message and operate every action at narrow widths. Keep icons, checks and dismissal controls intact. |
| User names, file names, URLs and amounts | Keep the exact string, isolate mixed directions with `bdi` and format quantities for the locale. | Check signs, units, punctuation, emoji and long identifiers. Preserve copy and selection. |
| Tables, plots, tab strips, editors and preformatted code | Preserve meaningful two-dimensional relationships and whitespace. Own scrolling inside the relevant viewport. | Reach both ends with the keyboard. Never hide overflow on the page to conceal a failure. |
| Empty collections and unavailable data | Show a meaningful empty state with an appropriate next action. | Distinguish zero from missing data. Preserve the accessible name when an icon stands alone. |

Run `bun run verify`. Inspect every catalog route at 320 CSS pixels. Exercise translated text, RTL, missing fonts, expanded labels, case-specific extremes, [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) and [user text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html). Check actual browser zoom at 200% and 400% in release review. A narrow viewport exercises reflow separately from zoom. Reject lost content, overlapping controls and page overflow. Require a keyboard and touch path to the full value for any intentional preview. A hover title alone is insufficient.

### Optical precision

Align three different things deliberately. The control owns hit geometry, the typeface owns the reading baseline and the renderer owns raster sampling. Judge the result with real text and at rest before reviewing hover, selection and motion. Keep geometry independent of theme.

| Pattern | Ownership | Acceptance |
| --- | --- | --- |
| Inline glyph | The icon box follows the font's [capital height](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length#cap). | Check small, medium, large and numeric sizes in Latin, mixed CJK and numeric lines. Center within 1 CSS pixel of the reference. |
| Control glyph | Center the square in its flex or grid slot. Keep space through state changes. | Retain explicit dimensions, check all weights for clipped ink and keep focus and pointer targets intact. Asymmetric artwork can have an intentional visual balance. Review outliers before adjusting individual paths. |
| Nested surface | Use the inner radius plus the actual inset between border boxes. Count the frame border once. | Check corners sharing both insets. Exclude flush rows, wide gutters, pills and deliberately square edges. |
| Divider and border | Share a one CSS pixel rule. Let the browser resolve fractional device coverage. | Keep separators visible in both orientations. Preserve distinct focus and high contrast strokes. Never snap the whole page to a physical pixel grid. |
| Optical canvas | Sample the painted slot, including fractional bounds, on [high density displays](https://web.dev/articles/device-pixel-content-box). | Match the slot to rounding tolerance under the raster budget. Keep CSS fallback, sharp corners and idle sleep. |

Run `bun run verify` for the catalog audit, shared stroke check and Chrome probes at 1×, 1.25× and 2×. Inspect the inline and control contexts separately. Review any differences from `bun run site:visual` at both widths and polarities before accepting a new reference. A passing box check cannot judge an asymmetric glyph’s visual weight.

### Layout stability throughout a component's lifecycle

**Design the complete set of states before sizing a component.** At a fixed viewport, font and locale, the same control should keep its layout box and focus target through every change of state. The component owns this behavior. Callers provide content, localized alternatives and any known data bounds. They should not have to measure the DOM, guess widths or insert empty placeholders.

Start with the initial server render, hydration and loading. Trace idle, hover, focus, press, selected, disabled, busy, success, failure, cancellation, retry, reset and unmount where applicable. Include a slow response arriving after a newer action. Identify which labels, glyphs, counters, shortcuts and actions can change simultaneously. Check the affected siblings and the next row as well as the trigger.

| What can change | Sizing rule | Utsuri implementation |
| --- | --- | --- |
| Icon, check, disclosure arrow, sort direction | Reserve a square for each possible glyph. Preserve the target through hover and focus. | [Icon state](#12-icon-selection-and-action-states) and [indicator space](#13-stable-space-for-conditional-indicators) |
| Localized label or short action result | Let all text alternatives size the same grid cell, including line breaks. Render only one readable value. | `Swap labels` |
| Field hint, validation or asynchronous feedback | Mount the region when reserving space (`reserveErrorSpace`) or when an error is active. Reserve at least one line and measure known longer messages when live validation should not shift siblings. Retain errors while actionable. | `Field reserveErrorSpace`, `OTPField reserveErrorSpace`, `InlineFeedback reserve`, `useActionFeedback(samples)`, date, tag and file controls |
| Count, percentage, price or live metric | Budget signs, separators, decimals, unit and digits. Use tabular numerals. Reserve the expected formatted extent and allow larger values to remain readable. | `Progress`, `Meter`, `Pagination`, `RollingNumber reserveValue`, `MetricTile reserveValue` |
| Toolbar, queue actions or stream controls | Allocate the largest simultaneous group before activation. Make unavailable actions disabled or inert. Keep the trigger at the same index and position. | Selection toolbar, upload queue, chart stream, search clear and password reveal |
| Loading or empty content | Use the final typography, line wrapping and media aspect ratio. With known text use `Skeleton loading` around the text. With unknown content reserve a representative size. | Progress showcase and chart plotting area |
| Requested expansion, insertion, filtering or resizing | Let actual content grow in its own region. Keep the trigger reachable, preserve scroll ownership and do not steal focus. | Accordion, tree, chat messages, uploads, table results, editable previews |
| Overlay, tooltip, dialog or drawer | Use a portal or the existing overlay layer. Keep the anchor in flow. Restore focus on dismissal. | Base UI primitives and the fixed edge rules in section 7 |

Use finite, localized text samples. Do not render duplicate controls, IDs or live regions for measurement. Hidden samples must never receive pointer or keyboard input. Avoid storing user data in samples. Keep `SizeMorph` inside a reserved area when other controls share the row. Motion may transform the foreground while its layout box stays fixed. With reduced motion, the destination must use the same geometry.

```tsx
function SaveLabel({ state }: { state: "idle" | "pending" | "failed" }) {
  const labels = { idle: "Save", pending: "Saving…", failed: "Retry" };
  return <Swap stateKey={state} labels={labels} />;
}
```

An unknown paragraph, user-generated error, additional record or larger font may need more space. Allow wrapping and expansion. Never cut off recovery instructions, shrink touch targets or add a nested scrollbar to hide a layout regression. In a selectable table, `batchActions` also renders with an empty selection so the inactive toolbar can be sized. Keep the renderer pure and handle an empty array.

## 4. Elevation, Dark Mode Light Hierarchy, Blur & Z-Index

### Surface roles

Give each panel one visible edge. A real border survives forced colors. The shadow adds depth and the keyboard outline communicates focus. Keep these three decisions independent. A nested menu can sit above a dialog while casting a smaller shadow than its parent.

| Role | Surface | Depth | Examples |
| --- | --- | --- | --- |
| Recessed | `--ut-surface-sunken` | None | Tracks, wells, grouped backgrounds |
| Resting | `--ut-surface` | None | Cards and static sections |
| Hint | `--ut-surface-raised` | `--ut-shadow-sm` | Tooltip, message actions |
| Anchored or transient | `--ut-surface-raised` | `--ut-shadow-md` | Select, menu, popover, toast |
| Modal | `--ut-surface-raised` | `--ut-shadow-lg` | Dialog, drawer, command palette |

Light themes use soft contact and cast shadows. Dark themes add a narrow inset highlight and reserve cast shadows for larger elevations. Two roles may share a color at a palette limit. Keep the border visible even there. Drawers only need a border at the exposed edge. Avoid adding a second perimeter with shadow spread.

Keep reading panels and sticky cells opaque. The backdrop behind a modal may blur the page. Reduced transparency and forced colors use a solid backdrop for native and portal dialogs. The same fallback applies inside a shadow root.

Use the interactive study at `/foundations#surfaces` to compare a card on different backgrounds. Open the nested list, apply a choice, then cancel a second choice. Review the exposed edge, keyboard focus and placement under both themes.

- **Radix-Style Stacking & Z-Index (No-Arms-Race Model)**:
  - **Root Isolation**: Components with local layers (`.ut-card`, `.ut-btn-group`, `.ut-table`) use `isolation: isolate` so internal `z-index: 1..4` never escapes.
  - **Portals**: Base UI renders overlays through portals. A container-scoped dialog keeps its portal within the preview frame.
  - **Minimal Semantic Tokens** (document chrome & portals): `--ut-z-sticky (20)` → `--ut-z-overlay (40)` → `--ut-z-modal (60)` → `--ut-z-toast (80)` → `--ut-z-tooltip (90)`.
### Disabled state and semantic continuity

Availability controls what a person can do. Keep the identity, value and meaning of the control visible. Resolve these dimensions independently.

| Dimension | Rule |
| --- | --- |
| Semantic role | Primary, warning and danger keep their hue. Quiet controls stay quiet. Ghost surfaces stay transparent. Actual samples such as color chips keep their color. |
| Value | Preserve checked, mixed, selected, current, sorted, expanded and pressed values. Retain labels, thumb position, marks, selection boundaries, progress, errors and reading order. |
| Availability | A local disabled prop overrides inherited availability. An explicit lock wins over pending styling. A pending action keeps its identity and busy semantics and rejects repeat activation. Loading data alone does not lock unrelated actions. |
| Interaction | Gate hover, press, pointer cues, highlights and optical effects on availability. Keep focus visible on controls that support keyboard discovery. |

#### Pattern

- Use the existing variant and value props. Derive colors in the theme resolver using OKLCH. Move lightness toward the sunken surface, reduce chroma, preserve hue and check the serialized foreground against its own fill. Keep geometry and typography stable. Use the same tokens for pre-paint CSS, custom palettes and shadow trees.
- Use neutral disabled tokens for unselected controls. Use the disabled accent pair for selected surfaces and the disabled mark for indicators. Reserve the semantic pairs for corresponding actions. Remove interactive elevation and light. Never dim a whole control or parent group with opacity.
- Keep enabled and disabled interaction rules disjoint. Cover native disabled, ARIA disabled and the primitive's data attributes. Use native disabled behavior by default. For a discoverable unavailable action use Button with disabled and focusableWhenDisabled. Block activation from both keyboard and pointer. Keep focus styles independent. A disabled link has no destination.
- Read-only fields support reading, selection and copying. Retain the field value. A date unavailable for booking can still receive navigation focus. Show a strike through the date and retain today's underline. Keep retry, cancel, close and local overrides available where their action remains valid.
- Disabled inputs follow native form submission behavior. Retaining a visible value does not add it to FormData. Use read-only where the value must remain part of the submission and the field supports it.
- Preserve data in locked tables and charts. Disable changes to filtering, sorting, selection and stream controls. Keep inspection and scrolling available. Rows, legends and upload statuses retain their information.

#### Acceptance

Review every interactive control and its delegated targets. Check server output, hydration, local overrides, lock and release, pointer activation, keyboard focus, pending conflicts, custom palettes, RTL, reduced motion, forced colors and open shadow roots. Verify by shape as well as hue. Target 4.5:1 for readable text and 3:1 for essential marks. Prefer system colors in forced colors. Do not require theme hues there.

Run the state contract, availability and token tests, the browser CSS audit and the embedded interaction checks through `bun run verify`. They reject blanket dimming, activation cues on locked controls, collapsed semantic colors, lost values and geometry changes. Compare the locked and unlocked controls in the Button composition example.

### System colors

In [forced colors](https://www.w3.org/TR/css-color-adjust-1/#forced-colors-properties), let the browser adapt control colors. Use Highlight and HighlightText together for selection. Where the control supplies both system colors, prevent the browser from drawing a text backplate over the selected background. Check the painted label as well as computed colors. Keep focus separate from selection and use GrayText for disabled marks. Give empty loading placeholders an inset dashed outline. The catalog compares rendered state colors to the browser’s system palette in both polarities.

## 5. Color System (`.itermcolors` → OKLCH)

- Import a flat XML `.itermcolors` palette with Background Color and Foreground Color, or use one of 16 presets across 9 pairs. Device mode defaults to Gruvbox Medium Dark and Rosé Pine Dawn. The editor stores the source XML locally. Export preserves untouched entries, including cursor, selection, and bright ANSI colors. Edited entries use sRGB. The preview treats RGB values as opaque sRGB without converting other color spaces.
- Derives 12-step OKLCH neutral (`--ut-n-1..12`) and accent (`--ut-a-1..12`) ramps plus semantic tokens.
- **First paint.** Ship the complete default palette in CSS for dark, explicit light and system light. Compare each emitted token with the [theme solver](packages/utsuri/src/tokens/theme.ts), including foregrounds and shadows. Measure solid fills with their serialized foregrounds. Move hover lightness away from the foreground and verify the rendered pair at 4.5:1 in every preset.
- **Interaction colors**. Use the original iTerm `Link Color` for `--ut-illumination`. Missing values fall back to ANSI 4. The text link token `--ut-link` is corrected separately for text contrast. Test serialized body, muted, subtle, link, error and success text at 4.5:1 across canvas, surface, raised and sunken backgrounds. Derive `--ut-focus` from the contrast-corrected `--ut-link`. Reserve raw illumination for optical feedback. Some palettes use the same swatch for both roles. Check Gruvbox Dark to see the distinction.
  - **Transient feedback**. Use `--ut-highlight` for translucent menu, command, select and navigation rows. Use opaque `--ut-surface-hover` for tables, message rows and standalone controls. Tint pinned cells with the current row color, including striped, hovered and selected rows. Light threads, seams, pointer spotlights, glides and interactive WebGL refraction and waves share the illumination hue.
  - **Readability**. Use `--ut-highlight-text` for highlighted labels and `--ut-illumination-edge` for the leading rail. Test text at 4.5:1 and the rail at 3:1 after the spotlight, glide and row tint overlap. Recheck the theme solver when changing layer opacity.
  - **Persistent states**. ANSI 4 supplies the accent for primary fills, checked controls, selection, current navigation and pressed fills. Keyboard focus takes precedence over the leading rail. Arrow navigation clears the old pointer spotlight. Keep destructive actions red and disabled controls inert.
  - **Regression checks**. Compare even and odd rows with sticky columns after scrolling, hover the current page and active reactions, then switch from mouse to keyboard in an open menu. Preserve chart series, H1 rendering, ambient lighting, reduced motion, CSS fallback and idle sleep.
- **Keyboard focus**. Apply this contract to native controls, components, templates, and embedded hosts. Follow [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html) and [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Utsuri requires the following geometry and checks.
  - Draw one solid 2px `--ut-focus` outline with a 2px gap on `:focus-visible`. Keep layout and existing shadows intact. In clipped rows and groups, inset the outline by 2px. On solid Accent calendar dates, use `--ut-on-accent` inset by 4px. Require at least 3:1 against the adjacent surface, including hover and selection.
  - For a shared input surface, frame the entire field including adornments. Suppress the inner outline only when the owner shows focus. Independently operable buttons retain their own indicators. Keep invalid borders red. Skip disabled native controls and preserve visible focus on reachable `aria-disabled` controls.
  - In forced colors, use system indicators and distinguish focus from selection. Keep the indicator visible with reduced motion, without WebGL and without the global reset.
  - Before release, use Tab and Shift+Tab through fields and triggers, arrow through open lists and dates, then press Escape in overlays. Verify focus returns to the trigger. Check both default themes, scrolled edges, sticky headers and narrow layouts for clipping, double rings and movement. Use Gruvbox Medium Dark to distinguish focus from selection.
- **Solid fills.** Keep the source color for `accent`, `success`, `warning`, `danger`, and `info`. Choose the higher contrast of black and white after rounding the fill to CSS hex. Check the Theme fidelity section of Accessibility Inspector for differences between swatches and rendered tokens. AA and AAA targets change the report only.
- **Sparse and monochrome palettes.** Missing ANSI 1–4 colors fall back to the foreground. ANSI 5 defaults to the accent. Use ANSI 6, 11, and 13 for chart extensions when available. Never inject saturation to differentiate gray series. Use labels and data tables when colors coincide.
- **Zero-FOUC Dual-Polarity Hydration**: `tokens.css` defines explicit `:root[data-ut-polarity="light"]` / `:host([data-ut-polarity="light"])` alongside `@media (prefers-color-scheme: light)` and `color-scheme: dark | light` so overriding OS polarity never flashes. `cacheThemeVars()` persists resolved `--ut-*` snapshots per polarity in `localStorage`, and `<head>` `preferencesScript()` synchronously restores polarity, `colorScheme`, and cached `.itermcolors` variables before first paint. Cross-document navigation uses reduced-motion-safe `@view-transition { navigation: auto; }`.
- **`.itermcolors`-Reactive Syntax Highlighting (Shiki)**: Unified SSG + CSR highlighting via Shiki's zero-WASM JavaScript RegExp engine (`createJavaScriptRegexEngine()`) and `createCssVariablesTheme()`, mapped directly to `--shiki-token-*` OKLCH variables so code blocks re-theme instantaneously with every `.itermcolors` preset.

## 6. Optical & Motion Grammar (Evidence-Based)

### Component defaults and regression coverage

Use the public component with the shared stylesheet. Adopt a behavior once, in the component or its shared primitive. A template can supply records, request handlers and application policy. Consumers should never have to install a demo initializer or select an experimental variant.

| Behavior | Production owner | Verification |
| --- | --- | --- |
| Chart motion | The chart model places labels on lines and draws filled bars by default for a single vertical series, with narrow lollipop stems available via `variant="stem"`. Preserve grouped, horizontal and non-Cartesian encodings. | [Chart defaults](packages/utsuri/test/chart-defaults.test.ts) and [live chart checks](apps/browser-tests/verify-charts.mjs) |
| Interaction and motion | The selected control owns its feedback. Keyed items follow their new positions. Virtualizers own recycled rows. Sound and vibration are opt-in. | [Targets](scripts/verify-targets.ts), [motion](scripts/verify-motion.ts) and [replacement](scripts/verify-direction.ts) |
| Text, language and editing | Section 2 covers every text slot. Sections 20 and 21 cover composition, local formats, direction and embedded controls. | [Content](scripts/verify-content.ts), [input](scripts/verify-input-intelligence.ts) and [localization](scripts/verify-localization.ts) |
| Position and scrolling | Sections 15 and 16 define focus return, scroll handoff, opaque fixed surfaces and independent edges. | [Continuity](scripts/verify-continuity.ts), [scrolling](scripts/verify-scrolling.ts) and [pixel checks](apps/browser-tests/verify-scroll.mjs) |
| Waiting, identity and recovery | Sections 17 through 19 cover pending actions, retained content, scoped state, undo and retry. | [Waiting](scripts/verify-performance.ts), [state](scripts/verify-state-continuity.ts) and [recovery](scripts/verify-recovery.ts) |

Keep synthetic latency, injected failures, alternate policies and instrumentation in [browser fixtures](apps/site/tests). Build them separately for verification. Keep the public catalog focused on supported behavior.

Review by behavior when adding components. Use the list bindings for stable children and active options. Skip displacement when identity or position belongs to a virtualizer. Check keyboard, pointer, reduced motion, cancellation, filtering and unmount. Exercise changes both with and without document enhancement. Run the content sweep, motion and chart probes with `bun run verify` and use the [local visual comparison](CONTRIBUTING.md) when a reference surface changes.

### Motion belongs to the interaction

The [motion direction study](docs/motion-direction.md) established a spring for direct input, clear replacement for labels and short translation for anchored overlays.

Commit the user's intent immediately. A visual effect can explain a change but must never delay input, own the value or restore an outdated result. A control must work without the effect. Follow [Apple's guidance on interruption](https://developer.apple.com/videos/play/wwdc2018/803/) and [Xbox motion settings](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117).

Use the existing optics manifest to review every component class. Choose the least movement that explains the change. Exempt classes still follow the state and focus rules. Never require a consumer to register a second event handler for feedback.

| Interaction | First response | Interruption and recovery |
| --- | --- | --- |
| Reading, static surface, chart | Keep content and type still. Use local light only where appropriate. | Stop decorative work offscreen. Never ripple on static content. |
| Press, toggle, drag | Show focus and pressed state at the target. Follow direct input without a delayed chase. | Release on cancel, blur or disable. Do not confirm a canceled action. Keep keyboard behavior equivalent. |
| Selection, tabs, menus | Update semantics first. Move a single indicator between eligible targets. | Redirect from the visible position. Keep selected, disabled and destructive states legible. |
| Overlay, drawer, navigation | Anchor entry to its trigger. Keep the destination readable during exit. | Reverse existing transitions. Escape returns focus. Reopening must not leave a second backdrop. |
| Reorder, queue, repeated results | Preserve keyed identity. Animate the displacement of surviving rows in local coordinates. | Preserve author transforms, scroll and focus. Cancel only effects owned by this list. |
| Async feedback and replacement | Reserve space per section 3. Present the latest value at the action. | Ignore stale completions. Keep only the current message accessible. Stop timers and observers on teardown. |

Use CSS transitions for reversible state changes. Use [cancelable animations](https://developer.mozilla.org/en-US/docs/Web/API/Animation/cancel) for keyed displacement. Prefer [transform and opacity](https://web.dev/articles/animations-guide) for motion. Limit layout animation to intentional resizing. Avoid animating every property. Respect reduced motion on first render and on live changes, including infinite effects. Retain the user's explicit optics choice when restrictions lift. Avoid delayed replay after returning to a tab. Sound and vibration require separate opt-ins and a visible equivalent. Neither is part of the default package behavior.

Utsuri's transition architecture is grounded in HCI and perceptual psychology research:

1. **Causal Origin Anchoring** (*Chang & Ungar 1993, UIST; Apple WWDC 2018 Fluid Interfaces*): Motion communicates causality by originating from the exact interaction point — anchored overlays (`Select`, `Popover`, `Menu`, `Tooltip`) animate along `[data-side]` from `--transform-origin`, and polarity switches (`applyThemeWithTransition`) expand radially from the triggering control via the W3C View Transitions API.
2. **Spatial Continuity** (*Rensink et al. 1997 Change Blindness; Heer & Robertson 2007 IEEE TVCG; Material 3 Container Transform; Paul Lewis 2015 FLIP*): Preserving spatial correspondence improves object tracking and lowers cognitive load. Utsuri applies local displacement and highlight transitions (`utsuri/optics` `enableFlip`) to toast queues, sliding menu/nav/select highlight pills, and reorderable lists.
3. **Proportionality & Asymmetric Optical Decay**: Fast enter (`110ms`), soft leave (`240ms`), brief exit (`180ms`), and `360ms` full-viewport theme transitions. Preserve the layout boxes of controls during feedback.
4. **Respectful Restraint** (*WCAG 2.3.3*): `prefers-reduced-motion: reduce` degrades radial theme wipes, FLIP glides, and local replacements to instant state updates.
5. **Studio Specular v2 & Affordance Honesty**:
   - **Boxed Surfaces (`ambient` vs. `interactive`)**: Single WebGL2 SDF shader combining a Linear-inspired bell-curve top specular lip, Apple Liquid Glass 2.5D SDF bevel normals (Blinn-Phong grazing specular), and `190px` Fluent Reveal proximity neighbor lighting. Static `ambient` containers stay warm monochrome with zero click ripples; `interactive` controls add subtle Link Color refraction and a single click caustic wave (`ButtonGroup` shares one continuous canvas). Buttons use flat-matte surfaces with a cursor-tracked 1px **Top Horizon Thread** (`--ut-px` via `utsuri/optics`, graceful centered fallback in pure CSS).
   - **Continuous Light Plane (`planar`)**: Flush menu & navigation lists (`.ut-nav-group`, `.ut-nav-list`, `.ut-menu-content`, `.ut-menu-submenu`, `.ut-command-list`, `.ut-select-list`) use `gap: 0` with one container-level `background-image` spotlight (`background-attachment: scroll`, staying pinned to the visible scrollport even when scrolled) bleeding smoothly across adjacent rows, paired with 1px fade-to-edge horizontal seams on hover and a 2px left rail that distinguishes selection from transient highlights.
   - **Exhaustive Optics Contract & Zero-Omission Gate**: `packages/utsuri/src/optics/manifest.ts` is the single source of truth classifying every `.ut-*` class (`ambient`, `interactive`, `morph`, `planar`, `exempt`), enforced by an automated contract test in `packages/utsuri/test/optics.test.ts`. Framework islands (React/Astro) attach lazily on first `pointerover` (zero SSR hydration mismatch), and user-authored components can opt in purely via CSS `--ut-optics-mode: ambient | interactive` or `data-ut-optics`.
   - **Optics Geometry & Slot Integrity**:
     - Every WebGL2 SDF surface resolves **all four corners independently** (`border-{top,bottom}-{left,right}-radius` → `vec4 uRads`, honoring `0px` sharp edges, asymmetric corners such as bottom sheets `14px 14px 0 0`, and `%` radii; never `parseFloat(...) || fallback` that coerces `0px` into rounded corners).
     - Scrollable optics hosts (`Drawer`, `Dialog`, `Menu`, `Select`, `Table`) counter-translate `.ut-optics-slot` by `(scrollLeft, scrollTop)` so specular borders stay pinned to the visible frame instead of scrolling away with content.
     - CSS selectors on optics-hosted components (`OPTICS_AMBIENT_CLASSES` / `OPTICS_INTERACTIVE_CLASSES`) must **never** use bare `> :first-child` or `> :not(:first-child)` (which collide with the prepended `.ut-optics-slot` canvas); always exclude `:not(.ut-optics-slot)`. Enforced automatically by `packages/utsuri/test/optics.test.ts` and `packages/utsuri/test/transition-contract.test.ts`.
   - **Morph (`morph`)**: A 200 ms spring for the Switch thumb, an SDF liquid-morph capsule for `SegmentedControl`, a Base UI indicator for `Tabs`, plus geometric Safe Triangle submenu corridors (`computeSafeTriangle`, `isPointInTriangle`) and Origin-Biased FLIP modal dialogs (`motion="flip"`).
6. **Micro-Transitions & Dynamic Content Sizing**:
   - **Three-Way Transition Grammar**:
     1. **In-place replacement**. Keep each control mounted and update its value. `Icon` tracks the symbol name. Keep the same symbol sharp across outline, fill, weight, selection and color changes. A check appearing in a reserved slot is selection feedback. Keep check marks and radio dots sharp through their opacity and scale transitions. Button, Toggle and ToolbarButton handle direct string changes. Use `Swap` with a label map to reserve width across known states. Only a different incoming symbol or changed brief label softens and sharpens as opacity rises from 0.72 to 1. First render and unchanged values stay still. Remove the old value immediately. Keep focus and geometry stable. Never blur whole controls, panels, prose, editable input or frequent counters. Use unkeyed reservations for live text. Reduced motion, reduced transparency and forced colors skip replacement effects.
     2. **Directional / Numeric Progression → Slot Slide**: Ordered counters (`RollingNumber`), steppers, and pagination keep vertical slot motion.
     3. **Spatial Movement → FLIP / View Transitions**: Toast queues, highlight pills, and theme wipes keep composite FLIP / View Transitions.
   - **Dynamic Content Width/Height (Dual-Track Rule)**:
     1. **Adjacent controls**. Use `<Swap stateKey={state} labels={labels} />` to reserve the largest localized label before any interaction.
     2. **Isolated Floating Pills / Status Indicators / Drawers → `ResizeObserver` Size Morph (`attachAutoSize` / `<SizeMorph>`)**: Measures an inner `width: max-content; white-space: nowrap` wrapper and transitions the outer `width`/`height` (`var(--ut-dur-enter) var(--ut-ease-out)`), avoiding FLIP `scale()` text/border distortion and avoiding CSS `interpolate-size`'s inability to interpolate between two `auto` content widths. Never place `SizeMorph` next to tightly packed buttons where resizing would shift neighbors.
   - **Automated checks**. [Transition contracts](packages/utsuri/test/transition-contract.test.ts) cover labels, selection glyphs, planar lighting and shared surfaces. [Browser verification](scripts/verify-direction.ts) checks rapid reversal, actual spring travel, status replacement and anchored movement.

| Category | Components | Enter | Exit / Leave | Notes |
|---|---|---|---|---|
| **Ambient Surface** | Card, Slide Frame, Table Row | Hover `110ms` `ease-out` | Leave `240ms` `ease-out` | Light specular only, no click ripple |
| **Direct Control** | Button (Top Horizon), ButtonGroup, Select | Hover `110ms` / Press `scale(0.975)` | Leave `240ms` | Flat matte + 1px horizon thread + caustic click |
| **In-Place Swap** | Icon, Swap | 200 ms glyph, 120 ms label | Immediate | Reserve all labels. Keep just the current value. |
| **Isolated Size Morph** | SizeMorph | Enter token | Enter token | Isolate intentional resizing from adjacent controls. |
| **Anchored Overlay** | Select, Popover, Menu, Tooltip | 140 ms opacity, 240 ms translation | 130 ms | Move 4 px from the anchor on the resolved side without scaling. |
| **Step of a task** | FlowView | 200 ms opacity, 260 ms translation | 130 ms | Move 16 px along the reading direction. A quick return reverses the same view. |
| **Modal / Portal** | Dialog, Drawer, Command Palette | Enter or settle token | Glide or exit token | Preserve focus and allow reversal. |
| **Reorder and navigation** | Toast and upload queues, menu highlight, theme | 220 ms displacement, 170 ms glide, 360 ms theme | Interrupt at current position | Use local translation for keyed rows and View Transitions for the theme. |

### Motion review

Progress and Meter translate a full-width fill inside the track. Base UI supplies the percentage for both components. The fill starts at inline start, including when the writing direction changes. Switch stretches the thumb toward the opposite end on press without resizing its layout box. Skeleton moves a single highlight inside its bounds and stays still under reduced motion or forced colors.

The catalog checks transitions on demo elements and their generated content. Name the properties, start without a delay and finish within 260ms. Rolling digits have 420ms to settle. Only loading highlights, live indicators and carets may loop. Reduced motion stops these loops and removes visible transitions. Test a reversal before the first transition finishes and check the final position against the accessible value.

## 7. Resilience, Shadow DOM & Accessibility

- **Optional Reset & Host Coexistence**: `utsuri/styles.css` (full) and `utsuri/no-reset.css` (host-safe for Tailwind / legacy apps). Base element rules use zero-specificity `:where(...)`; components carry self-sufficient `box-sizing: border-box` and `font: inherit`.
- **Defensive CSS**: `min-inline-size: 0` on flex/grid text slots, `overflow-wrap: anywhere` for prose/titles, single-line `text-overflow: ellipsis` only where full content is accessible, `scrollbar-gutter: stable`, contextual scroll boundaries (section 16), `dvh` modal caps.
- **Edge-to-edge scrolling** uses one [scrollport](https://www.w3.org/TR/css-overflow-3/#scrollport) per pane. The outer frame scrolls. Its header and footer stick to their respective edges. Wheel and touch input over either bar scroll the same pane. The native track spans the frame, even when the text column is narrow. The [component styles](packages/utsuri/src/css/components.css) establish this layout without JavaScript.
- **Composition** places `.ut-scroll-body` between optional `.ut-scroll-header` and `.ut-scroll-footer` siblings in a height-limited flex column. Keep the reading width, padding and gaps inside the body. Applying overflow or a separate height limit to the body creates a second scrollport. For programmatic scrolling, read and write `scrollTop` on the parent. Use `.ut-page-header` for the document header.
- **Scroll edge effects**. Consider all four edges of each scrollport independently, including [side edges](https://developer.apple.com/documentation/uikit/uiscrollview/leftedgeeffect). Use [logical directions](https://www.w3.org/TR/css-logical-1/) so inline start and end follow the reading direction. A fixed or sticky bar qualifies when content in the same pane can scroll beneath it. An adjacent pane, a floating button or an overlay with no underlying scroll range needs no edge effect.
  - **Placement**. Start the transition at the inner boundary of a pinned surface or at the edge of a bounded inner scroll pane when no bar is present. Leave the main browser document viewport bottom clear—the viewport frame is already a natural boundary, so only pinned sticky headers and bounded inner scroll panes paint edge fades. In horizontal LTR text, block start (header) fades down, block end (composer) fades up, inline start (leading controls) fades right and inline end (trailing controls) fades left. Mirror the inline pair in RTL.
  - **Activation**. Show the effect only while content extends past that edge. At the start, only the end can be active. In the middle, both can be active. At the end, only the start can be active. When content fits, neither is active. Evaluate each axis separately.
  - **Corners**. A full-viewport glass layer inherits all four radii from the scrollport. Keep the focus outline outside the clip. Test the painted corners against the edge center with the content scrolled on both axes. No consumer clipping wrapper or duplicate radius is required.
  - **Material**. Use the shared `--ut-scroll-blur` (12px) and `--ut-scroll-tint` (78%) for bounded list and sticky-bar scroll glass. Dialogs and form-bearing overlays use a shallow pure gradient (`--ut-space-4`, `backdrop-filter: none`) so active form inputs stay sharp. Adjust the surface color and fade distance for context. Modal scrims separately dim the page with `--ut-scrim-color` and `--ut-scrim-blur`. Soften moving content at each open edge. Where a bar covers the content, the bar owns the same transition. Use an opaque surface for fixed and sticky controls. Start the fade outside the surface on the moving side. Reserve translucent backdrops for independent floating layers and modal scrims. Keep labels sharp. Remove hard dividers between the bar and moving content. Never stack fades and blur on the same boundary or double the tint at corners. Keep text, focus indicators, scrollbars and hit targets clear.
  - **Acceptance**. Exercise start, middle, end and no overflow on each supported axis. Resize with focus at the edge, check LTR and RTL, and verify corners when both axes scroll. Verify that independent panes respond only to their own scroll position. Scroll high-contrast content behind each pinned surface. Confirm visible diffusion beneath the label and along its inner edge. An opaque cell with a blurred outer strip fails this check.
- **Shared implementation**. Use the existing sticky bar or pinned cell inside the component. Consumers do not need a blur prop, a scroll listener or a second scrolling wrapper. Set `--ut-scroll-color` on the frame to match its background.
  - **Open edges**. The shared [scroll styles](packages/utsuri/src/css/utilities.css) cover tables, ScrollArea, virtual lists, tabs and unoccupied panel edges. For two-axis scrollports, place the content and both sticky overlays in the same grid cell. The overlays fit the client area inside the tracks. Ignore decorative optics slots when locating the content. When pinned columns release, resume the inline blur automatically.
  - **Block edges**. The sticky header and footer reserve `::before` for the [soft scroll edge effect](https://developer.apple.com/design/human-interface-guidelines/scroll-views). Sticky table headings use `::after` below each cell. Keep the filter outside the heading. With a sticky navigation group directly below the toolbar, the group alone paints the transition.
  - **Inline edges**. Internally, `.ut-sticky-left` and `.ut-sticky-right` pin the first and last columns or controls at logical start and end. In a horizontal strip, place these wrappers directly inside `.ut-scroll-x`. Use `::before` on the inward side. Avoid applying a mask to the pinned controls themselves.
  - **Padded content**. Keep the height constraint and overflow on the scrollport. Move padding from `.ut-scroll-y` to a single direct `.ut-scroll-content` child around the rows. This keeps the sticky masks aligned with the clipping edges and clear of native scrollbars. Existing unpadded lists need no changes.
  - **Dense surfaces**. Use the full blur radius with compact transition depth for tables. Limit the fade to the distance scrolled. At a pinned corner, start both fades outside the cell and clip adjacent strips to avoid overlap. [Sticky state queries](https://developer.chrome.com/blog/css-scroll-state-queries) activate the effect only while pinned. Without support, keep opaque sticky surfaces. Below 30rem, table columns release their pins and inline focus clearance together.
- **Fixed headers** use an opaque surface and a soft lower edge without a horizontal rule. Paint the panel reflection above the header so the rim continues across the header. Keep the reflection inside the native scrollbar and transparent to pointer events. Keep focus visible around the whole command field, including its leading icon. Give a separately focusable clear button its own ring. Keep chat frames bounded at compact widths and let the message stream and long drafts scroll independently.
- **Independent scrolling regions**. Each scrollport owns its edge effects, clipping and native track. A fixed toolbar outside a list stays outside its viewport. A sticky toolbar inside a list owns that edge. Paint a neighboring sticky pane above a page header’s extended fade, while keeping the pane below the header’s actual bounds. Never combine offsets, pin states or glass heights across regions. Scroll chaining may transfer input at an endpoint. It must never transfer visual state.
- **Nested navigation**. Use one [native sticky](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position) group heading below the local toolbar or inside the open edge. Use an opaque surface so links cannot show through. While pinned, soften the lower edge with a short surface gradient. Keep this edge free of backdrop filters. Deeper headings move with their content. Keep intermediate wrappers clipped without creating more scrollports. Measure the first heading for focus clearance when it wraps. Keep focused disclosures visible after collapse. These defaults require no consumer flags or scroll handlers. Table corner cells still share one table viewport.
- **Review**. In the [scrolling checks](scripts/verify-scrolling.ts), check a fixed toolbar, a sticky toolbar and a nested disclosure. Scroll each pane in both directions. Hold its neighbor stationary and compare rendered pixels, focus and scroll offsets. Test a wrapping heading, short viewport, reduced motion and forced colors. Check the open edge against high contrast stripes. Switch the moving layer between black, white and stripes. Pinned surfaces must remain unchanged. Compare the softened edge with the same gradient at zero blur. A blur declaration alone cannot verify the painted result.
- **Message composer**. In conversations and thread replies, anchor the [message composer](https://getstream.io/chat/docs/sdk/android/compose/message-components/message-composer/) in the sticky footer. Use a [soft scroll edge effect](https://developer.apple.com/design/human-interface-guidelines/scroll-views) wherever messages can pass beneath it.
  - **Outer bar**. Let `.ut-scroll-footer::before` span the scrollport and mirror the header's fade upward. Share the header's blur and depth tokens. Fade the effect out as the last message clears the bar. Omit it for short conversations and standalone fields. Avoid a permanent divider.
  - **Editing surface**. Keep `.ut-composer` opaque on `--ut-surface-raised` so messages cannot compete with draft text, the caret or attachment controls. Keep the field's focus ring clear of the fade. Apply blur once along the moving edge above the bar.
  - **Acceptance**. Check the conversation and thread independently at the middle and end of the scroll range. Confirm the last message and its actions are fully visible at the end. Repeat with a multiline draft, attachments and the mobile keyboard open. Check that the draft scrolls at its height limit and that the solid fallback preserves legibility.
- **Component defaults** keep titles, search fields and actions outside the moving content. React components supply this structure. A vertical `VirtualList` accepts an optional `header`. Menus and virtual lists use compact edges. The command palette uses the same opaque header and edge fade. Keep simple fades for editable text and code so the caret and selection remain legible. Preserve the native thumb and track. ScrollArea paints its interactive thumb above the viewport.
- **Visibility** uses [CSS scroll-state queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Conditional_rules/Container_scroll-state_queries) and scroll timelines. The [optics binding](packages/utsuri/src/optics/engine.ts) measures bars, table headings and pinned widths for keyboard clearance as titles wrap, drafts grow and columns resize. Without measurement, `--ut-scroll-overlap` defaults to 1.5rem. Reduced motion, reduced transparency, forced colors and unsupported effects retain solid bars. The layout requires no wheel handlers or JavaScript scroll listeners.
- **Auto-size inputs** use CSS `field-sizing: content` for multi-line composers and `.ut-textarea[data-autosize]`.
- **Avatar & Corner Badge Separation**: `.ut-avatar` keeps `overflow: visible` so corner status dots (`.ut-avatar-status`) and `.ut-badge-anchor` indicators never clip, while `.ut-avatar > img` clips independently via `border-radius: inherit`.
- **Independent scrolling** stays local to editors, long drafts, code blocks, tables and virtual lists. Horizontal scrollports reach their frame's bottom border. Vertical virtual lists with a sticky header account for its measured height in [TanStack Virtual](https://tanstack.com/virtual/latest/docs/api/virtualizer). Each surface owns one scrollport per axis.
- **Panel spacing** uses `--ut-panel-inset` for Dialog, Popover, Drawer and Composer. Dialogs keep their padding inside the scrolling frame. The composer extends the editable area to its inner borders. This follows the same separation of content and indicator insets as [SwiftUI content margins](https://developer.apple.com/documentation/swiftui/view/contentmargins(_:_:for:)-1lt8b) and [Android edge-to-edge lists](https://developer.android.com/codelabs/edge-to-edge).
- **Regression checks** run with `bun run verify`. The CSS contract checks new overflow declarations. The [site audit](scripts/verify-site.ts) discovers scrolling elements by measured overflow on both axes, including elements without a Utsuri class. The pixel test compares stripe contrast at the edge, 12px inward and 36px inward, then checks sharp endpoints and a stable scroll range. The [stylesheet audit](apps/browser-tests/verify-colors.mjs) flags unclassified sticky and fixed surfaces. The [browser suite](apps/browser-tests/verify-scroll.mjs) runs with native scrollbars and verifies wheel input, stable scroll range, short content, logical pinning, keyboard clearance, narrow tables, reduced motion and forced colors. Site checks cover search navigation, long drafts, split views, the last virtual row and mobile drawers.
- **Native scrollbars** use `scrollbar-width: thin` and `scrollbar-color: var(--ut-border-strong) transparent`. The operating system controls thumb visibility and spacing within the track. Tabs retain their hidden track. Keep the fade inside the list track and clear of both arrow slots. Show it only where more tabs remain. Keep arrow slots stable throughout overflow. Reveal selection within the list without scrolling the page on mount. Verify the rendered gradient at both ends and midway in both reading directions.
- **Shadow DOM**: `adoptStyles(shadowRoot)` shares one Constructable Stylesheet (`adoptedStyleSheets`); theme tokens inherit across the boundary. Mounting a control may read the host optics preference. Only an explicit `setEnabled` call publishes engine state to its root. Each segmented control uses its own canvas visibility to select the CSS fallback.
- **WCAG 2.2 & Touch-First Adaptation**: `@media (hover: hover) and (pointer: fine)` prevents sticky touch hover; `@media (pointer: coarse)` uses the target rules in section 14 and sets field text to `font-size: max(1rem, 16px)`; `env(safe-area-inset-bottom)` protects drawers and bottom sheets; `touch-action: manipulation`; `1px solid transparent` on borderless controls + `Highlight` focus outline under `forced-colors: active`; CJK IME composition safety; Cancel-first focus on destructive dialogs.
- **Permanent-to-Modal Responsive Sidebar Pattern (`SidebarShell` / `useSidebar` / `.ut-sidebar-shell`) & Overlay Scope (`scope="viewport" | "container"`)**: Standard workspace layout pattern (aligned with Material 3 Standard-to-Modal Navigation Drawer and shadcn Sidebar). Above `breakpoint` (default `860px`), renders a single `sidebar` source inline inside `.ut-sidebar-pane` (`var(--ut-sidebar-w, 264px)`); at or below `breakpoint`, automatically switches the same `sidebar` content into a Left Modal `Drawer` (`side="left"`, backdrop, Escape dismissal, focus restoration) instead of stacking vertically above main content. Desktop (`open`) and compact (`openMobile`) states stay strictly independent so closing a mobile drawer never collapses the desktop sidebar on resize; `useSidebar()` exposes `isCompact`, `open`, `openMobile`, `toggle()`, and `closeMobile()`. All modal overlays (`Drawer`, `Dialog`, `CommandPalette`, and `SidebarShell`) accept `scope?: "viewport" | "container"`: full-page apps and scrolling pages default to `"viewport"` (document portal), while bounded frames (`.ut-app-frame`, embedded previews, split panes) pass `scope="container"` to measure container width via `ResizeObserver` and render inline (`modal="trap-focus"`, `position: absolute`) strictly inside the frame without covering outer page chrome. `Drawer` also supports `side="right"` (inspectors/settings) and `side="bottom"` (mobile bottom sheets), with optional `trigger` for controlled drawers.
- **Iconography (Phosphor Icons + Iconify Compatibility)**: First-party `utsuri` generates tree-shakeable React 19 and pure-SVG icons directly from official `@phosphor-icons/core` (MIT) with zero unofficial wrappers and zero runtime network requests. Standardized on `--ut-icon-sm` (`14px`), `--ut-icon-md` (`16px`), `--ut-icon-lg` (`20px`) inheriting `currentColor`, defaulting to `regular`. Follow the state rules in section 12. Downstream apps needing the full 1,500+ Phosphor catalog or brand logos can pair offline Iconify (`@iconify-json/ph` + `unplugin-icons`) with `.ut-icon`.

## 8. Catalog and component ownership

The [catalog](apps/site/src/data/components.ts) owns component names, categories and routes. Search, navigation and browser audits consume the same entries. Keep changing catalog totals out of landing page copy and search titles.

Lead with the component name and when to use it. Place optical behavior beside the preview title. Give each example one descriptive heading using `site-example-title`. Reserve badges for information within the example, such as a live status. Use [CatalogTrail](apps/site/src/components/CatalogTrail.astro) for category and detail pages so navigation inherits the same wrapping, focus and touch behavior as the public breadcrumb.

### Quality review

Review the smallest usable example in a real workflow. Record the failed interaction, its owner, and the check that prevents a repeat. A passing screenshot covers the captured state only.

| Review | Acceptance | Evidence |
| --- | --- | --- |
| First paint | Visible labels name controls and indicators before JavaScript runs. Hydration preserves the names and values. | [Static Pages checks](apps/browser-tests/pages.mjs) and the [catalog accessibility tree](scripts/verify-site.ts) |
| Color and input | Test the final foreground and fill at rest and on hover. Check focus and activation with a keyboard and a coarse pointer. | [Token tests](packages/utsuri/test/tokens.test.ts), [browser colors](apps/browser-tests/verify-colors.mjs) and [hit testing](scripts/verify-targets.ts) |
| Composition | Keep separators with their destinations, avoid horizontal page scrolling at 320px and preserve full labels when text expands. Test both reading directions. | [Content stress tests](scripts/verify-content.ts) and [direction checks](scripts/verify-direction.ts) |
| Motion and recovery | Keep focus, dimensions and user input stable during interrupted transitions, delayed responses, cancellation and retry. Check reduced motion. | [Lifecycle](scripts/verify-lifecycle.ts), [motion](scripts/verify-motion.ts) and [recovery](scripts/verify-recovery.ts) |
| Adoption | Build a clean application from the archive. Verify server rendering, hydration, keyboard input, Shadow DOM isolation and the CSS fallback. | [Archive smoke test](scripts/pack.mjs), [embedded fixtures](apps/browser-tests/verify-embedded.mjs) and an independent consumer review |

When a visual reference changes, compare the same viewport, fonts, theme and device scale. Inspect the target bounds and repeat at the same pixel origin to separate component changes from changes to the surrounding layout. Keep the original tolerance and review each changed image.

Use the [Base UI component index](https://base-ui.com/react/overview/quick-start) as a functional reference. The installed package's component documents define the versioned coverage check. Utsuri provides styled React APIs and does not promise every upstream part or prop. Use `DropdownMenu` for Menu, `Divider` for Separator and `ToastViewport` for unsolicited external notifications. The editable text of `Autocomplete` may be a custom value. `Select` uses Base UI Select. `Combobox` uses Base UI Combobox and commits a listed value. `Form` supplies native submission and field validation. `useForm` provides TanStack form state.

The header uses the Japanese signature うつり above the smaller Latin name. Its accessible name is Utsuri. Use the simplified sun and reflection alone for the favicon.

## 9. Authoring and automation

Run `bun run verify` from the repository root. The following checks should fail when their corresponding contract breaks.

| Contract | Automated evidence |
| --- | --- |
| Component coverage | [Coverage](packages/utsuri/test/coverage.test.ts) checks installed Base UI component documents against named exports and examples. Every public React component needs a page or a documented composition owner. Duplicate slugs fail. |
| Integration | [Examples](packages/utsuri/test/examples.test.ts) compiles each visible TSX example verbatim. Include every import, state binding and event trigger. The site TS and TSX files must compile against source and built declarations. [Site verification](scripts/verify-site.ts) visits every component page in both polarities, on mobile, with forced interaction states and through Chrome's accessibility tree. |
| State ownership | [Interaction roles](packages/utsuri/test/interaction-roles.ts) separates controls with their own disabled branches from delegated surfaces. The [optics manifest](packages/utsuri/src/optics/manifest.ts) classifies component CSS selectors. A new pointer control needs both decisions. |
| Illumination | [Color checks](apps/browser-tests/verify-colors.mjs) inspect nested CSS rules and reject direct Accent or selection tokens in ordinary hover and highlight declarations. Primary fills, active reactions and current items keep their roles. Chrome checks preset contrast and WebGL uniform values with distinct action and light colors. |
| Keyboard focus | Run `bun run verify`. [Token tests](packages/utsuri/test/tokens.test.ts) cover presets, imports and cached colors. The [browser suite](apps/browser-tests/verify-colors.mjs) checks CSS roles and contrast. The [site audit](scripts/verify-site.ts) checks computed rings and geometry. Repeat the keyboard checks in section 5 for new controls. |
| State precedence | [Browser checks](scripts/verify-controls.ts) exercise selected rows, reactions, toggles and current navigation. The [browser suite](apps/browser-tests/verify.mjs) tests pointer-to-keyboard handoff, focus rings and destructive menu items. |
| Geometry | Test both scrollbar axes, sticky cells, scaled popup entrances and stable control dimensions. Keyboard users must reach scroll content, navigate grouped controls and dismiss overlays. |

Inspect the rendered result for an unfamiliar control, custom palette or optical treatment. The audit cannot infer the intended meaning of an arbitrary color, prove contrast over every background or detect every inline style override.

The `data-agent-secret`, `data-agent-hidden`, and `data-agent-confirm` attributes carry intent for consumers that explicitly honor them. They do not redact browser data, prevent interactions, or enforce approval. Applications must authorize sensitive actions independently.

## 10. Workflow checks

### Interaction review and regression

Review every new primitive, variant and composed example against section 6. Identify the semantic state owner, feedback surface, protected geometry and stop condition. Exercise pointer, keyboard, touch where available, disabled state, quick reversal, resize, reduced motion, backgrounding and unmount. For any exception, explain why the movement helps the task and name a regression check.

1. Run `bun run verify`. The [motion contract](packages/utsuri/test/motion-contract.test.tsx) checks transition declarations in base, components and utilities. Choose specific CSS properties and shared timing tokens. The [site audit](scripts/verify-site.ts) visits the full catalog with reduced motion, checking rendered Utsuri elements for persistent animation loops and transitions longer than 1 ms. Also inspect pseudo-elements, portals and any dynamically mounted states in the relevant scenario.
2. The [browser tests](scripts/verify-motion.ts) interrupt a keyed list at 65 ms. Require real travel, less than one pixel of discontinuity and intact author styles. Check the actual WebGL indicator against wrong-way movement and return to origin. Verify keyboard focus after Escape, removal of nested hosts, and runtime preference changes. The menu highlight must align with its focused item within one pixel even before pointer input. Measure decorative layers separately from in-flow rows.
3. Use the browser frame timestamp for animation. Clamp negative and long deltas. [Frame callbacks share a timestamp](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) that can precede a later input handler. Target the first visible response within 50 ms on a representative device. Record sample conditions. A canvas readback measures a draw, not display latency. Profile the entire frame at 60 and 120 Hz before claiming those refresh rates.
4. Keep text in the DOM. Bound each decorative canvas to a scale of 2, a maximum side of 4096 pixels and 2,097,152 pixels in total. Reduce raster resolution for oversized surfaces without changing their CSS boxes. Render intersecting surfaces on demand. Require zero additional idle draws in the [optics budget check](apps/browser-tests/verify.mjs), which also verifies that a live preference change cannot re-enable explicitly disabled optics.
5. The default gate compares pixels before and after a reversible action and must detect a deliberately different state. For an optional cross-build check, run `bun run site:visual` locally on macOS after building the site when a change affects one of the three [visual subjects](scripts/verify-visual.ts). Check 320 and 1150 px in both polarities. A size change or any pixel channel differing by more than 8 of 255 fails. Compare `.utsuri-snapshots/actual` to `scripts/baseline` before accepting intentional changes. Recording with `bun run site:visual:record` refuses to overwrite existing references. Keep machine-specific captures out of the package.

### Lifecycle regression gate

Run `bun run verify` for the full gate. [Site verification](scripts/verify-site.ts) checks control position and size under forced interaction states across the catalog and templates. [Lifecycle verification](scripts/verify-lifecycle.ts) drives real transitions with motion enabled at 320 px in dark mode and 1150 px in light mode. It samples the target, controls and neighboring regions using [animation frames](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) and [layout dimensions](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/offsetWidth). This keeps intentional press transforms separate from layout movement. A one-frame change that returns to the starting size must fail the detector's positive control if missed.

For each new stateful pattern add a representative sequence and its reversal, including the longest localized label, the narrowest supported layout and failure recovery. Wait for the actual visible outcome. Assert the expected semantic state and focus. Fail on any integer-pixel change in the protected layout boxes or detachment of the original control. Report the viewport, scenario, element, first failing frame and before/after coordinates. Check clipping and overflow separately. CSS transforms, subpixel motion, font swaps before the first sample, third-party content and unsampled paths need separate visual or targeted checks. Keep instrumentation in verification code only.

- Use [empty states](https://carbondesignsystem.com/patterns/empty-states-pattern/) to explain missing results and offer a relevant action. Clearing a table filter returns focus to the search field. Keep the row count available to assistive technology.
- Keep [pagination](https://design-system.service.gov.uk/components/pagination/) bounded as the dataset grows. Use an ellipsis only for skipped pages. Reserve a consistent total width for gaps so Next stays stationary. In narrow containers, show Previous, an editable current page, the total and Next. Enter jumps to a valid page. Escape or blur restores the current page. Identify controls by role or class because optical layers can change child positions.
- Keep calendar dates as local date strings. Test reversed intervals, same-day ranges, browser validation, reset and disabled fields.
- Check free-form tags with IME Enter, canonical duplicates and long labels. Each removal has its own accessible name. Use a fixed choice group for a controlled vocabulary.
- Pair a drop target with keyboard browsing. Verify size rejection, repeated picks, clearing, disabled interaction and submitted form data. `FileDropZone` only selects local files. `UploadQueue` starts an injected transport when autoStart is enabled.

### Hierarchy, scheduling and transfer contracts

- **TreeView** uses [React Aria Tree](https://react-aria.adobe.com/Tree) with treegrid semantics. Give each node a stable ID across all branches. Keep selection, expansion and keyboard focus independent. Use the [APG arrow conventions](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) and mirror horizontal movement in RTL locales. The tree shares the continuous light plane. Preserve its selected rail under pointer movement.
- **Calendar** uses [Calendar](https://react-aria.adobe.com/Calendar) and [RangeCalendar](https://react-aria.adobe.com/RangeCalendar). Keep date strings separate from timestamps. Set the same locale and initial focus on the server and client for reproducible previews. The focused date controls the agenda. Moving focus must not commit a new selection. Keep range endpoints distinct from the span. The screen-reader paging button must advance the calendar without submitting a form.
- **UploadQueue** uses the same file chooser and validation as FileDropZone. Default concurrency is three. Use a queued ID per addition, even for repeated file names. Canceling an attempt invalidates later progress and completion from that attempt. The host transport must honor AbortSignal to stop network work. Report percentages from 0 to 100. Resolve after the server accepts the upload and reject on failure. Disabling pauses waiting jobs. Unmount aborts active attempts. Keep retry explicit and supply safe user-facing messages with formatError.

## 11. Action feedback and incoming notifications

Choose the location by cause. Apply this to every component, template, example and application integration, including keyboard shortcuts, background jobs and retries. The transport and elapsed time do not change the cause. See [Primer notification messaging](https://primer.style/product/ui-patterns/notification-messaging/), [Primer copy](https://primer.style/product/scenario-patterns/copy/) and [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

| Situation | Feedback location | Acceptance |
| --- | --- | --- |
| Selection, toggle, pin, sort or quantity change | The changed control or content | Expose the state to assistive technology. Skip redundant announcements. |
| Copy | `CopyButton` or the originating menu trigger | Show success only after the clipboard write resolves. Keep failure visible and allow retry. |
| Save, export, upload or other client action | The control, field, row or job record | Show pending work, the outcome and a recovery path. Preserve input on failure. Keep delayed results accessible after navigation. |
| Menu or dialog closes | The surviving trigger or affected record | Return focus appropriately. Keep the result available outside the dismissed surface. |
| Unsolicited external event outside the current view | A durable inbox or event record, with an optional low-priority `ToastViewport` notice | Announce once without moving focus. Dismissal must preserve the record. |
| Blocking problem or required decision | A persistent inline error, banner or alert dialog | Keep the explanation and next step available until resolved. |

### Copy feedback

Keep the accessible name, focus, geometry and hit target stable. For both labeled and icon-only actions, use `CopyButton`. After the clipboard write settles, swap the icon in its existing slot (check on success, persistent warning on failure) and, when labeled, swap the visible text to localized `"Copied"` (or custom `copiedLabel`) via `Swap` so sighted users receive immediate confirmation with zero layout shift. Keep delayed progress and error details anchored outside layout. Escape dismisses the detail. Focus or hover reveals it again. Retry with the same button. Announce the localized result through one mounted status region and hide duplicate visual detail from assistive technology.

For a dismissed menu, reserve space at its surviving trigger or row for every localized outcome, including pending, failure, custom success and any initial prompt. Use `useActionFeedback(reserve)` or an unkeyed `Swap` in a single status region. Test wrapping and adjacent positions at narrow and wide widths through retry and recovery. Avoid fixed widths, clipping and relying on CLS alone.

### Implementation

Keep one `useActionFeedback()` instance per independent action. Render its `feedback` beside the trigger before the first interaction. For externally managed state, keep `InlineFeedback` mounted and update its content. Use one polite status region per outcome. Avoid duplicate live regions, color-only results and resizing buttons. A validation error also needs an association with its field.

```tsx
function SaveDraft({ save }: { save: () => Promise<void> }) {
  const action = useActionFeedback();
  return (
    <div>
      <Button pending={action.pending}
        onClick={() => void action.run(save, {
          pending: "Saving…", success: "Draft saved.", error: "Unable to save. Try again.",
        })}>
        Save draft
      </Button>
      {action.feedback}
    </div>
  );
}
```

Resolve the operation only on success. Handle diagnostics and domain errors at the operation boundary. A newer run, `report`, `clear` or unmount invalidates a late result. This protects the displayed state. Pass the supplied AbortSignal to cancellable work. The caller owns persistent writes and any reconciliation. Clear stale messages when the target changes.

Mount one `ToastViewport` with a stable `clientId` and a `subscribe` function that returns cleanup. Classify events in the trusted adapter before delivery. Drop command responses, same-client echoes, local timers and events of unknown origin. Preserve correlation through retries and reconnects. Never relabel a local action as external. The kit cannot authenticate provenance.

```ts
const mention: IncomingNotification = {
  kind: "notification", origin: "external", id: "mention-42",
  sourceId: "collaborator-session", title: "Mika mentioned you in Design review.",
};
```

Require a distinct source, stable event ID, nonempty title and no request ID. The viewport remembers the last 256 accepted source and event ID pairs per mounted client. The adapter owns durable deduplication, authorization, history and suppression of events already visible in context. Utsuri exposes no imperative snackbar queue.

### Regression checks

Run `bun run verify`. The source audit guards the kit, site and browser fixtures against direct toast managers and clipboard writes. Unit tests check malformed events and server rendering. Browser checks cover keyboard copy, pending, rejection, retry, focus, geometry, stale results, local echoes, replay, dismissal and incoming delivery. For new actions, exercise each outcome in context and assert that no transient notification appears. Inspect narrow and wide layouts in both themes. Check with a screen reader that each outcome is announced once, focus remains usable and recovery is possible without relying on the timeout.

## 12. Icon selection and action states

Keep the same icon mounted and sharp when its weight changes. A symbol replacement, such as Send becoming Stop, can use the short entrance effect from Section 6.

A filled icon answers “Which choice is active?” A control can be open, focused, hovered, pressed down by a pointer or busy without being selected. Keep those signals distinct. Use [Fluent 2 iconography](https://fluent2.microsoft.design/iconography) for the regular and filled distinction, [Apple SF Symbols](https://developer.apple.com/design/human-interface-guidelines/sf-symbols/) for context and [Material Symbols](https://developers.google.com/fonts/docs/material_symbols) for the separation of fill and stroke weight.

| Intent | Rest | Active | Owning state |
| --- | --- | --- | --- |
| Pin, notification preference or reaction | Regular | Fill while selected, including when disabled | Toggle state or a boolean `aria-pressed` |
| Navigation destination | Regular | Fill the current page icon and retain the current link treatment | `aria-current="page"` |
| Tab, segment, exclusive or multiple choice | Regular | Fill each selected option and retain the indicator | Selected value or group membership |
| Menu with a persistent choice | Regular | Fill the selected item icon and keep its check | Item `active`, independent of keyboard highlight |
| Disclosure, tree or accordion | Directional caret | Change direction and expose expansion | `aria-expanded` |
| Switch, checkbox, radio or mixed state | Native control affordance | Thumb, check, dot or mixed mark | Checked state on the control |
| Copy, retry, send, delete, close or open a panel | Regular | Show the action result where appropriate | Action feedback in section 11 |
| Hover, focus, pointer down or loading | Keep current shape | Use the existing surface, focus or progress treatment | Interaction state |

### Ownership and exceptions

- Supply the icon as a child of `Toggle`, `Button` or `ToolbarButton`. Use `Toggle variant="reaction"` for compact reactions. For `Tabs`, `SegmentedControl` and `ToggleGroup`, pass an optional `icon` name alongside a text label. Keep the existing semantic control, label and state as the source of truth.
- For native controls and static links, pass the same boolean to the semantic attribute and `Icon selected` or `renderIconSvg(name, { selected })`. For a current link use `aria-current={selected ? "page" : undefined}`. The SVG alone cannot announce selection.
- Explicit `weight` wins for fixed artwork and the icon catalog. Set `selected={false}` on a secondary icon that must ignore its parent choice. Avoid deriving weights in feature code.
- React and static SVG use the same reviewed set in `packages/utsuri/src/icons/index.ts`. New glyphs default to regular until reviewed. Check both shapes at 14, 16 and 20 px. Reject changes that introduce a box, change direction or obscure the object. Keep arrows, checks, plus, minus, close, status and command glyphs stable. Use bold for small check indicators and reserve duotone for illustration.
- Preserve the view box, dimensions, current text color and focus outline. Keep text or a separate visible state cue alongside fill. Hide decorative icons from assistive technology. Name icon-only controls and keep a [toggle button label](https://www.w3.org/WAI/ARIA/apg/patterns/button/) stable. Follow the [disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) for expandable content.

### Acceptance and regression

Run `bun run verify`. Compare the actual SVG shapes in React and static output, including explicit overrides, mixed state, disabled selection and disclosure. Test controlled, uncontrolled and grouped choices. Activate by keyboard and pointer. Confirm that hover and focus leave the glyph unchanged, deselection restores it, switching moves the fill, and the control retains its dimensions. Inspect narrow layouts and both polarities for clipping, legibility and a visible non-color cue. Use `--ut-highlight-text` on the selected reaction tint and verify at least 4.5:1 contrast for its label across all preset surfaces. Review new icon pairs in the [icon catalog](/components/icon) before adding them to the selected set.

## 13. Stable space for conditional indicators

Size a row for the states it can enter. A check, sorting arrow or other transient glyph must fit without moving its label, shortcut, neighboring rows or focus target. Changing the available width, language or text size may reflow a label. Changing only the selection must preserve the same lines.

- Use `active: false` on an unchecked `DropdownMenu` or context menu item and `active: true` when selected. Omit the property for commands that cannot be checked. The shared `MenuItemContent` keeps the shortcut and check separate. A custom host supplies its own role, accessible state and keyboard handling.
- Select and Combobox keep the indicator space mounted while Base UI mounts the check on demand. Autocomplete suggestions and plain commands need no empty check column. Sortable table headers reserve space in unsorted, ascending and descending states. Static headers remain unchanged.
- Use the internal `IndicatorSlot` for a single conditional glyph. It occupies one nonshrinking `--ut-icon-sm` square at the logical end. Keep it decorative and noninteractive. The control owns the accessible state. Let the label shrink and wrap, including inside long tokens. Size the surface to its content within the available inline space. Do not clip the label or lock row height.
- For controls whose action changes, reserve the widest label with `Swap`. For an unchanged action such as copy, keep its label stable and follow [Copy feedback](#copy-feedback). Keep progress, validation detail and new content in their own region. Give independent actions a real focusable target.

### Acceptance and regression

Measure the same content and font at the same available width before and after activation. [Cumulative Layout Shift](https://web.dev/articles/cls) can exclude shifts within 500 ms of user input, so a good score alone cannot validate a checkable row. Compare label width and height, row and popup extent, the following row position and shortcut position. Repeat on keyboard and pointer input, at narrow widths and with long localized labels. Check that no horizontal overflow appears. Verify the check is absent when off and accessibility state follows the control. Test plain commands without a check slot, switches between options, and the first sort from an unsorted header. Keep absolutely positioned status regions inside the table. At 320 px verify document width and vertical wheel handoff at the end of the inner scroll range. Run `bun run verify`.

[Fluent 2 menus](https://fluent2.microsoft.design/components/web/react/core/menu/usage) allow long labels to wrap. [Radix menu indicators](https://www.radix-ui.com/primitives/docs/components/dropdown-menu) separate the checked mark from the row. [MDN on layout](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work) explains how hidden elements can retain their space. Utsuri reserves only the small wrapper so empty rows need no hidden SVG.

## 14. Interaction precision

A target owns one action. Its visible shape, focus ring and active hit area can differ. Reserve the hit area in layout before adding decoration. Keep adjacent actions disjoint, including when a row is selected, scrolling or disabled.

| Input or surface | Contract | Review |
| --- | --- | --- |
| Mouse and keyboard | Use the native control or Base UI primitive. Activate through its semantic action. Keep focus visible. | A press released outside a button must not commit. Enter or Space commits once according to the control's keyboard model. |
| Coarse pointer | Use the shared 44 × 44 CSS pixel touch target. Preserve compact artwork with a wrapping label or reserved space for a hit extension. | Probe the center and four sides with browser hit testing. Adjacent taps must reach their respective actions. Never let an invisible extension cover a neighbor. |
| Scroll and drag | Let the browser pan lists. Reserve drag handling for the control that owns the axis. Provide a tap or button alternative. | A pan starting on an action must scroll without activating it. Clear transient feedback on cancellation, lost capture, blur and disable. |
| Dense or inline content | Let prose links follow line boxes. Keep a seven-day grid or OTP sequence together when 44px cannot fit. Preserve at least 24px per cell. Native hidden inputs use their visible owner. | Check short labels, wrapping, scroll clipping, portal content and keyboard access. Document any new exception and exercise it in the browser. |

The internal touch goal follows [WCAG 2.5.5 Enhanced](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html). [2.5.8 Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) defines a separate 24px threshold and exceptions. Review [pointer cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html) and [dragging alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) independently. Passing the probes alone does not establish conformance.

Use `--ut-target-touch` for the shared touch size and `--ut-target-min` for the compact floor. When a compact control needs a local desktop height, use `var(--ut-touch-target, 28px)` so coarse pointers still inherit the shared size. Keep the command palette's touch targets stationary throughout entry. Use opacity to reveal the surface. A click commits the optical wave. A pointer press alone must not start it.

Review hit areas in the component catalog. Run `bun run verify` for the catalog sweep and gesture probes. When adding controls, check the semantic target before tuning the glyph. Keep overrides in the shared styles. Test a deliberately obstructed target to prove the hit test detects a failure.

## 15. Spatial continuity

A person should be able to resume reading or acting after a change. Identify the scroll owner, the identity of the content, the initiator and the next valid focus target before choosing a transition. Preserve these relationships even with motion disabled.

| Family | Default | When the context changes |
| --- | --- | --- |
| Buttons, fields, toggles, sliders and feedback | Keep the same DOM control and caret. Announce results locally. | Validation may focus the invalid field. An incoming notification never claims focus. |
| Dialog, alert, drawer, popover, command and menu | Let Base UI own dismissal, containment and return to the opener. | When an action removes the opener, return to the next equivalent control, then the previous one, then a named task entry. For a new task use an explicit final focus target. |
| Tabs, pagination, accordion, tree and calendar | Keep keyboard focus and selection distinct. Reveal only the necessary part of a focused item. | Move within the owning pane. A programmatic selection must not pull the entire page to an offscreen widget. |
| Steps of one task | Use `FlowView` with a stable key for each step. Move focus to the new title, or to the control marked `data-flow-focus`. | Going back returns to the control marked `data-flow-return`. Leave focus alone when it is outside the step. Keep drafts above the view and passwords out of state. |
| Tables, virtual lists, queues and tags | Use durable item IDs. Preserve the visible record when earlier rows arrive. | Filtering starts a new results view. A removed tag returns to its editor. Removing a queued file keeps the next available file action in reach. |
| Scroll areas, conversations and split views | Remember each view independently while mounted. Follow appended content only while at the end. | A deliberate send can return to the end. Reading older messages takes precedence over streaming. A different conversation must not inherit a pending scroll. |
| Documentation navigation | Keep browser history, fragment navigation and page scroll restoration native. | Keep the current navigation link visible inside the sidebar. Do not move the document or seize focus on arrival. |

Use `useScrollContinuity` for custom vertical feeds and `positionKey` on ScrollArea to switch between independent views. Keys identify a reading context, never a render or a message count. Use immutable arrays and stable, unique IDs for changing collections. Positional keys are only suitable for static order. Preserve native scroll anchoring for ordinary content. Let the [TanStack virtualizer](https://tanstack.com/virtual/latest/docs/api/virtualizer) own measured offsets and [Base UI](https://base-ui.com/react/components/dialog) own focus restoration. Follow the [dialog return guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) when an opener disappears.

Review every new component against the closest family. Run `bun run verify`. Compare identity, focus, document position and local offsets before and after the action. Allow one CSS pixel of rounding for stable positions. Check normal and reduced motion, small and large viewports, empty lists, a removed opener, a prepend, switching views, and an append while reading history. Never compensate for a jump with a page-wide scroll reset.

## 16. Scrolling

Apply horizontal fades to the element that scrolls. A highlighted `pre` inside a code viewport must let long lines paint through its own bounds. Check the start, middle and end of a long line after highlighting. Standalone scrolling code keeps its own fade.

Keep one scroll owner per reading task and axis. Remove unnecessary same-axis nesting before adding a boundary. A fixed bar, edge fade or custom scrollbar changes presentation only. Keep the track on the outer frame and the inner body in normal flow. Preserve reading position and focus as described in section 15.

| User intent | Owner | Boundary |
| --- | --- | --- |
| Read through a page | Embedded ScrollArea, table, virtual list with or without a header, code sample | Allow native vertical chaining at both ends, including when the content fits. |
| Browse sideways | Horizontal list and tab strip | Contain the horizontal axis. Leave the vertical axis available to the surrounding page. |
| Work independently | Navigation pane, transcript, thread | Contain the pane. Inside it, a reading list can hand off to the pane. |
| Complete a temporary task | Menu, select, command palette, popover, drawer or dialog | Contain the outer scrollport. Preserve the overlay primitive's separate focus and document lock policies. |

Use the default ScrollArea for continuous reading. Set `boundary="contain"` on an independent ScrollArea. For custom workspaces set `data-scroll-boundary="contain"` on the actual scrolling element. Apply it only where crossing the edge would interrupt another task. The default follows [native scroll chaining](https://www.w3.org/TR/css-overscroll-1/#scroll-chaining). Browsers decide when a gesture transfers. Never forward wheel deltas or cancel touch input to simulate chaining.

Menu and option surfaces can appear in a document or a popup. The popup owns its height limit and sets `data-scroll-boundary="contain"` on its scrolling element. Keep the surface class independent of both decisions. In the catalog, label custom compositions and show the public API in Usage.

Review each new scrollport with short and long content, in both directions and with a keyboard. Keep keyboard focus visible and reachable. The [scrolling checks](scripts/verify-scrolling.ts) nest three levels to verify handoff. Run `bun run verify` to check actual scroll offsets, boundaries across the catalog, horizontal isolation and modal containment. Verify trackpad momentum and touch on target hardware before claiming device parity.

## 17. Perceived performance

The first response, the wait and the result are separate decisions. Start work immediately. Keep synchronous feedback on the next paint and remove expensive work from input handlers. Measure [interaction latency](https://web.dev/articles/inp) separately from request duration. Our indicator delays are presentation choices, independent of INP.

| Family | First response | While work continues |
| --- | --- | --- |
| Fields, selection, navigation, overlays, motion | Update the control, caret, selection or focus immediately. | Never debounce primary interaction or block it with an entrance animation. Keep the last usable view while deferred content changes. |
| Save, copy, submit, import and other actions | Set pending and guard repeat activation on the initiating control. Preserve keyboard focus. | Reserve space. Wait 200 ms before presenting transient text. After 3 s offer a specific explanation or cancellation when available. Show success or failure immediately, even for a one-frame wait. |
| Tables, lists, charts and cards | Reserve the final shape for first load. | Use Skeleton for missing content only. Keep valid results visible during a refresh, mark the region busy and announce outcomes outside it. Never present another user’s or another query’s data as current. |
| Uploads, progress and streaming conversations | Show measured progress or actual content immediately. | Keep Stop or Cancel operable. Never invent percentages, delay tokens or announce every frame. |
| Status and recovery | Keep one local status mounted and reserve the longest known message. | Ignore superseded results. Keep drafts and prior results on failure. Provide retry beside the action. Cancellation must stop supported work and never report success. |

Use `useActionFeedback` for promises, `Button pending` for the trigger and `usePendingIndicator` for externally controlled operations. The latter returns `quiet`, `waiting` or `slow` while pending and `idle` otherwise. Give consecutive operations distinct keys. Forward the action signal to the transport. Call `clear()` to cancel or `report()` to replace the outcome. A signal cannot undo a committed write. See [React’s stale content guidance](https://react.dev/reference/react/Suspense) and [delayed indicators](https://mui.com/material-ui/react-progress/#delaying-appearance).

Review every component against its family. Run `bun run verify`. Check the first frame, fast and slow responses, no minimum dwell, error, retry, replacement, cancellation, unmount, keyboard, narrow screens and reduced motion. Check busy semantics, visible feedback, focus, duplicate activation and stable geometry independently. Simulated delays exercise state transitions. They do not establish field performance.

## 18. State continuity

A person returning to a task should find unfinished work where they left it. A different recipient must never see that work. Identify the owner, stable key, lifetime and reset event for every new state. Check a switch in both directions before approving the design.

| Family | Preserve | Clear or recompute |
| --- | --- | --- |
| Fields, forms, chat and attachments | Keep unsent text and attachment references by recipient, workspace and thread. Keep drafts after failure. | Clear only the submitted draft on acceptance. Forget deleted records. Never cache passwords, OTPs, file handles, permissions or private data in browser storage. |
| Tables, lists, trees, charts and calendars | Key search, sort, page, selection, expansion and visibility by logical view. Use record IDs across reorder and independent scopes for unrelated datasets. | Reset page on a new query. Clamp invalid pages. Distinguish a hidden row from a deleted record. Reset the owner on dataset replacement or loss of access. |
| Tabs and disclosures | Lift controlled values above an unmount. Use keepMounted only for small, trusted panels with local state. | Hidden controls remain in the DOM and may submit or run effects. Disable or unmount inactive form fields when necessary. |
| Navigation, sidebars and layouts | Keep the same owner across responsive changes. Separate desktop preferences from mobile presentation. | Recompute geometry. Close temporary drawers and follow section 15 for focus and scroll. |
| Feedback, overlays, uploads and commands | Keep progress with its job and errors with the attempted action. | Do not replay commands, dialogs, focus, hover, press, approvals, toasts or obsolete completions. Follow section 17. |
| Display, icons and optics | Derive visual state from the current semantic value. | No independent persistence for decoration or animation. |

Use `useScopedState(scope, initial)` above the switching subtree. It returns a value, a React-style setter and `forget(scope?)`. The initial value is shared as an immutable default. Keep keys finite and stable. Encode composite identities with JSON tuples. Use the returned setter for the original scope and cancel late work before deletion. Unmount the owner on identity changes such as sign-out. Never use a global cache. Explicitly saved theme preferences keep their own storage policy.

Use `DataTable viewKey` when one mounted table serves multiple stable views with the same schema. Supply stable row IDs. For dynamic or unbounded records own state above the view and forget discarded entries. Use React keys for a deliberate reset. See [React state identity](https://react.dev/learn/preserving-and-resetting-state) and [Base UI Tabs](https://base-ui.com/react/components/tabs).

Run `bun run verify`. Exercise A → B → A, overlapping IDs, reorder, edit, disclosure, explicit reset, deletion, submission, responsive changes and reload. Check the first committed view for stale content, including disabled and hidden fields. No state should move between independent roots or survive an owner reset.

### Catalog review

Assign each catalog entry one primary owner before merging. Apply the stricter rule to nested content. A dialog closes with its interaction, for example, while an unfinished edit inside it belongs to the record. The catalog test checks coverage and uniqueness. The browser audit checks storage on every component page.

| Owner and review question | Catalog entries |
| --- | --- |
| Parent data. Does a replacement render only the current record? | icon, card, divider, badge, timeline, breadcrumb, avatar, empty-state, meter |
| Form or record. Does switching records isolate edits and close temporary popups? | segmented-control, select, input, checkbox, radio-group, switch, slider, color-picker, form, tag-input, date-range-field, autocomplete, checkbox-group, combobox, field, fieldset, number-field, toggle, toggle-group |
| View. Do stable IDs survive reorder and does replacing the view clear unrelated state? | pagination, table, charts, virtual-list, calendar, tree-view, scroll-area |
| Panel. Should the content stay mounted when hidden? | accordion, tabs, collapsible, flow-view |
| Current interaction. Does leaving the owner end the interaction without replay? | button, dropdown-menu, command-palette, popover, dialog, drawer, toast, alert-dialog, context-menu, menubar, navigation-menu, preview-card, toolbar, tooltip |
| Job. Can a late update change another job? | progress, upload-queue |
| Ephemeral input. Does changing owners discard the code or file selection? | otp-field, file-drop-zone |

## 19. Error recovery and reversibility

Before implementing an action, name the affected record, who owns the change, when it becomes final, and what survives failure. Inspect both the action and the route back to work. Use [WCAG 2.2 error prevention for consequential submissions](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html) and the [ARIA alert dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/).

1. **Prevent loss.** Keep reversible edits direct. For irreversible deletion, name the target and loss in an `AlertDialog`. Start on Cancel. Escape must have no effect on the record. Recheck the target before applying. Return focus to the source on cancellation, or to its surviving neighbor after removal.
2. **Undo locally.** Use `useRemovalHistory` for staged removals from a stable source. Filter by ID, preserve order and undo one action at a time. Re-adding a record retires its old undo entry. Keep Undo near the affected content, keyboard accessible, without a timer. Clear history at checkout, reset or owner change. Never describe a committed external write as undone without a confirmed inverse operation.
3. **Recover precisely.** Use `useActionFeedback` for one request. For independent, retry-safe jobs use `useRetryableBatch` with stable IDs. Keep successes, show failures per record and retry only failed IDs. Cancel stops local scheduling and signals the active job. A canceled request can still have reached the server. Reconcile uncertain outcomes before repeating any write. Never replay an order, payment or send automatically.
4. **Stay in context.** Preserve input, focus, reading position and unaffected selection. Keep results in the owning field, list or job. Reserve control and status space. Avoid countdowns, global histories, persistent storage and local-action toasts. Reset or remount the owner when changing identity. Reject stale responses after cancellation, retry, reset and unmount.

### Recovery review

Assign one primary recovery path per catalog entry. Nested actions inherit the risk of the operation they perform. A reusable control cannot infer the consequence from its label, color or icon.

| Primary path and acceptance | Catalog entries |
| --- | --- |
| Present current data. Preserve useful content on refresh failure and name the next step for empty results. | icon, card, divider, timeline, breadcrumb, avatar, empty-state, meter, charts |
| Correct in place. Keep edits and explain invalid input. Escape restores the prior choice where applicable. Keep secrets ephemeral. | segmented-control, select, input, checkbox, radio-group, switch, slider, color-picker, form, tag-input, date-range-field, autocomplete, checkbox-group, combobox, field, fieldset, number-field, otp-field, toggle, toggle-group, pagination |
| Dismiss safely. Return focus and preserve the underlying view. Gate irreversible commands at the operation owner. | accordion, tabs, dropdown-menu, command-palette, popover, dialog, drawer, alert-dialog, collapsible, context-menu, menubar, navigation-menu, flow-view, preview-card, toolbar, tooltip, scroll-area |
| Restore by identity. Preserve unrelated edits and position. Offer local undo or confirm permanent removal. | badge, table, virtual-list, calendar, tree-view |
| Recover the affected task. Keep progress scoped, prevent duplicate submissions, expose retry and cancel where supported. | button, progress, upload-queue, file-drop-zone |
| External notification only. Keep the durable outcome at the source. | toast |

Run `bun run verify`. Exercise confirmation and cancellation, consecutive removals, partial success, interrupted work, repeated retries and late completion. Verify keyboard focus, narrow layouts, reduced motion and status announcements. Test the owning application against real transport and authorization semantics before shipping.

## 20. Input intelligence

Treat editing, composition, acceptance and submission as separate events. Preserve raw text, selection and native editing commands until the user accepts a change. Only the owning control may transform input. Keep application shortcuts out of editing surfaces, including shadow roots.

- **Compose.** Show provisional text immediately. Defer search and table pagination changes until composition ends. Check [IME key events](https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event) including the boundary signal 229. Never consume a candidate key just to block an application action.
- **Commit.** Use `Input onCommit` for explicit plain Enter. Use `ComposerInput` inside a form for Enter to send and Shift+Enter to insert a line. Respect canceled events, modifiers, repeat, read-only and disabled states. Let the form own validation and submission. A conventional textarea keeps native Enter behavior.
- **Insert.** Preserve both sides of the selection. Insert at the caret and return focus without scrolling. Retain browser undo when available. Follow [setRangeText](https://developer.mozilla.org/en-US/docs/Web/API/HTMLTextAreaElement/setRangeText) for the fallback. Count visible characters with `countGraphemes`, while DOM selection offsets and native maxlength use UTF-16 units.
- **Paste.** Read only the current paste event. Preserve punctuation, leading zeros, line breaks and secrets. Only TagInput treats a multiline or tab-separated paste into an empty draft as a list. Trim and normalize each tag at acceptance. Keep first occurrences in order. Undo the whole import in one operation. Leave existing drafts and ordinary text to native paste.
- **Secrets.** Use `PasswordInput` for passwords and tokens. The reveal button keeps the caret, selection and on-screen keyboard. Submitting or resetting the form hides the value. Spelling checks stay off because some browsers send the text to a service. Pass `error` to `OTPField` for a rejected code. Announce the reason and return focus to the first cell.
- **Review.** Do not record raw input, OTPs or clipboard contents in telemetry or persistent storage. Test full keyboards, touch, long strings, RTL, combining marks, emoji, native undo, form serialization, owner changes and late composition. Check the [editing scenarios](scripts/verify-input-intelligence.ts) with `bun run verify` and a real IME on each supported platform before release.

### Input review

Assign one primary input responsibility to each catalog entry. Apply additional responsibilities to nested editors.

| Responsibility and acceptance | Catalog entries |
| --- | --- |
| Text editing. Accept a single intentional commit and preserve the draft on cancellation. | input, tag-input, field, fieldset, form, timeline, badge |
| Filter and suggest. Keep the candidate window independent of selection and result navigation. | autocomplete, combobox, command-palette, select, table, virtual-list |
| Structured input. Keep intermediate edits local and let each parser own validation, formatting and paste. | date-range-field, calendar, number-field, otp-field, color-picker, pagination, slider |
| Choice and navigation. Preserve roving focus, typeahead and native activation. Keep shortcuts out of child editors. | button, accordion, tabs, segmented-control, dropdown-menu, checkbox, radio-group, switch, breadcrumb, tree-view, checkbox-group, collapsible, context-menu, menubar, navigation-menu, flow-view, toggle, toggle-group, toolbar |
| Overlays. Let the active editor handle composition and editing before dismissal or focus handoff. | dialog, drawer, alert-dialog, popover, preview-card, tooltip |
| Files. Use the browser picker or explicit drop. Never intercept text paste to inspect files. | upload-queue, file-drop-zone |
| Presentation. Preserve text selection, copying, reading position and native shortcuts. | icon, card, divider, charts, toast, progress, empty-state, avatar, meter, scroll-area |

## 21. Localization, writing direction and embedded components

- **Scope once.** Native document language drives client defaults. Use one `Localization` boundary when the server knows the language, when a subtree differs or when mounting into a shadow root. Pass the same locale to server and client. Keep the first render deterministic with [React server snapshots](https://react.dev/reference/react/useSyncExternalStore). Never guess the request locale from the server machine.
- **Own system copy.** Translate visible defaults, status changes and accessible names together. Application content and explicit labels remain caller-owned. Keep IDs, URLs, ISO dates and form payloads stable. Use locale-aware numeric formatting, full messages with reorderable arguments and bidirectional isolation for mixed user content. Fall back to English copy for unsupported languages while preserving valid Intl formatting.
- **Time.** Prefer [Temporal.PlainDate](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal/PlainDate) for calendar days. Format instants with Intl and the scope time zone. Never convert a calendar day through the viewer's time zone. Keep a deterministic fallback without requiring a polyfill.
- **Direction.** Inherit language and explicit direction at the boundary. Pass direction to [Base UI](https://base-ui.com/react/utils/direction-provider) and locale to React Aria. Mirror previous and next controls, preserve physical chart axes, numbers and media. Keep focus and application state when locale changes.
- **Embedding.** Treat each [shadow tree](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM) as an independent surface. Adopt styles once per root. Keep portals, shortcuts, focus return and observers local. Never install a reset on the host. Avoid document selectors, global language mutations and shared mutable formatter settings.
- **Review.** Check every new component for generated text, values, navigation, portals and global listeners. Run the catalog audit and [localization checks](scripts/verify-localization.ts) with English, Traditional Chinese, Japanese, German and Arabic. Verify simultaneous roots with conflicting host styles, live switches, SSR hydration, native and fallback date paths, keyboard behavior, narrow layouts and disposal.
