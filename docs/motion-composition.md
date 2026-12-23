# Motion and state changes

## Choose the smallest useful cue

1. **Required feedback.** Show focus, selection, progress and the result in the control or nearby text. The cue must survive a frozen frame, forced colors and reduced motion. Keep the same control mounted and reserve enough room for the longest result.
2. **Contextual transitions.** Use the trigger inside a Card as the origin of a Dialog. Keep the card ambient. Use the existing bounded `motion="flip"` or choose `motion="scale"` to omit travel. Base UI owns Escape and focus return. Replace obsolete work on restart and clear it on stop or unmount. Never wait for an animation to commit a result.
3. **Optional effects.** Start with decoration off. The [voice note study](../apps/site/src/components/MotionStudy.tsx) uses a one-second transform sequence only while reading the note and only after explicit opt-in. The five bars carry no data. Hide them from assistive technology and keep the status text. No pointer tracking, audio, model, microphone, or additional renderer is involved.

Skeleton, the streaming cursor and the live dot share a two-cycle default. Use `--ut-status-iterations: 0` on the nearest wrapper to skip the cues, or `1` for one cycle. Keep the setting local. A viewport portal inherits from its actual DOM parent. The opt-out affects only these status cues. Reduced motion and forced colors suppress all three independently. The stream still updates after the dot settles.

```tsx
import { Skeleton } from "utsuri";

export function Preview({ loading, title }: { loading: boolean; title: string }) {
  return (
    <section className="preview" aria-busy={loading}>
      <Skeleton loading={loading}>{title || "Untitled"}</Skeleton>
    </section>
  );
}
```

```css
.preview { --ut-status-iterations: 0; }
```

## Reproduce the behavior

Open Foundations at `#motion-study`. Press Enter on **Review note**, then Escape. Focus must return with the original state intact. Confirm and stop, then enable the voice animation and simulated failure. Expect reading, thinking, writing and a retry message in one persistent status region. Clear the failure option and retry. The result should appear in the same space without a focus jump. Repeat with reduced motion. A production app should derive phases from real events and abort outstanding requests. The study uses timers only to simulate those events.

Run `bun run pages:build` and `bun apps/browser-tests/pages.mjs chromium` with Firefox and WebKit runs using `firefox` and `webkit`. The [regression checks](../apps/browser-tests/verify-status.mjs) cover the narrow layout, keyboard return, cancellation, failure, retry, RTL and motion settings. Forced colors run where emulation is available. The [catalog check](../scripts/verify-motion.ts) rejects infinite CSS animations in the sampled components.

## Reference decisions

These are design observations from public examples. No registry code or paid assets are required.

- [Animate UI](https://animate-ui.com/docs) exposes [hover and press scale](https://github.com/imskyleen/animate-ui/blob/43ac1f4d356eb0c2fd162a45d0b4e735a948a5fb/apps/v1/apps/www/registry/primitives/buttons/button/index.tsx). Keep feedback on the button to avoid implying that the entire card accepts clicks.
- [Motion Primitives](https://motion-primitives.com/docs/morphing-dialog) coordinates [shared layout and keyboard handling](https://github.com/ibelick/motion-primitives/blob/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core/morphing-dialog.tsx). A bounded origin offset preserves the trigger relationship without duplicating content or focus management.
- [Cult UI](https://www.cult-ui.com/docs/components/expandable) separates [expansion state and timing](https://github.com/nolly-studio/cult-ui/blob/d71b1428b811c2779d46ea41b7ef8c9f9c9991c2/apps/www/registry/default/ui/expandable-card.tsx). Reserve space for short updates so nearby actions stay put.
- [React Bits](https://reactbits.dev/get-started/changelog) [reverts split text](https://github.com/DavidHDev/react-bits/blob/7fe393495a743d9ffa48665818c5a60ff99b77bc/src/ts-default/TextAnimations/SplitText/SplitText.tsx). Preserve the cleanup discipline and update whole phrases to avoid per-character announcements.
- [Libraries.dev](https://libraries.dev/) handles [pause and motion preferences](https://github.com/Jakubantalik/Libraries.dev/blob/d25a1ec56affa146096b509626b2eb87ce8d1587/packages/thinking-orbs/src/ThinkingOrb.tsx). Finite CSS cues need no continuous render loop.
- [Aceternity UI](https://ui.aceternity.com/components/card-spotlight) uses a [pointer-driven mask](https://ui.aceternity.com/registry/card-spotlight.json). Leave pointer feedback to Utsuri optics. The optional signal follows the task phase and works with a keyboard.

## Component audit

The root React exports at the [audit baseline](https://github.com/VdustR/utsuri/tree/97ddfbe) match all 89 [previous entries](component-boundaries.md). The policy column is a static design decision. **Feedback** requires a legible state, **Context** permits a transition when it explains a change, and **Static** needs no independent effect. Decoration is off for every row.

Each sample passed a Chrome mount, RTL to LTR switch and unmount check in ordinary DOM and a shadow root with adopted styles at 390 × 740. The sample column identifies a [Usage example](../apps/site/src/data/components.ts) or a supplementary composition for exports without a direct example. The 56 examples and two groups ran in both roots. Components inside closed overlays can remain deferred. The probe checked errors, focus, page scroll, width, host styles and portal cleanup after unmount. It did not exercise every interaction or measure every frame. A toast portal during mount and retained Base UI style elements after unmount are expected.

Separately, Chrome with 4× CPU throttling ran both stylesheet revisions side by side in shadow roots. At 4.1 seconds the original shimmer, cursor and live dot still had three running animations. The new sample had zero after starting the same three. This counts animation objects, not power consumption. Restarting the study and unmounting during processing left zero of one pending stage timers. No screen reader or physical device measurements were made.

| Export | Chrome sample | Policy | State or boundary to preserve |
| --- | --- | --- | --- |
| [Accordion](../packages/utsuri/src/index.tsx) | accordion | Context | Keep expansion tied to the item and its trigger. |
| [AlertDialog](../packages/utsuri/src/index.tsx) | alert-dialog | Context | Return focus after dismissal even if entry is interrupted. |
| [Autocomplete](../packages/utsuri/src/controls.tsx) | autocomplete | Context | Keep the active option visible as the list changes. |
| [Avatar](../packages/utsuri/src/display.tsx) | badge | Static | Preserve the fallback or label at the same size. |
| [Badge](../packages/utsuri/src/display.tsx) | badge | Static | Preserve the fallback or label at the same size. |
| [BarChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [Breadcrumb](../packages/utsuri/src/index.tsx) | breadcrumb | Feedback | Retain link identity and focus during navigation. |
| [Button](../packages/utsuri/src/index.tsx) | button | Feedback | Keep the trigger mounted through pending and completion. |
| [ButtonGroup](../packages/utsuri/src/index.tsx) | Mixed group | Static | Let each control own its feedback. |
| [Calendar](../packages/utsuri/src/calendar.tsx) | calendar | Feedback | Keep focus and the selected date distinct during navigation. |
| [Callout](../packages/utsuri/src/display.tsx) | Mixed group | Static | Keep the message available after any entrance. |
| [Card](../packages/utsuri/src/index.tsx) | card | Static | Use ambient light only. Put the action on a trigger. |
| [Chart](../packages/utsuri/src/charts.tsx) | Mixed group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [ChartStreamBar](../packages/utsuri/src/charts.tsx) | Chart group | Feedback | Keep pause and live state legible after the pulse ends. |
| [Checkbox](../packages/utsuri/src/index.tsx) | checkbox | Feedback | Show checked or pressed state without movement. |
| [CheckboxGroup](../packages/utsuri/src/controls.tsx) | checkbox-group | Static | Let each control own its feedback. |
| [Collapsible](../packages/utsuri/src/controls.tsx) | collapsible | Context | Keep visibility and keyboard reachability in sync. |
| [ColorPicker](../packages/utsuri/src/index.tsx) | color-picker | Feedback | Preserve the selected value without relying on hue motion. |
| [Combobox](../packages/utsuri/src/index.tsx) | combobox | Context | Keep the active option visible as the list changes. |
| [CommandPalette](../packages/utsuri/src/index.tsx) | command-palette | Context | Keep search focus and the current command while filtering. |
| [ComposerInput](../packages/utsuri/src/input-intelligence.tsx) | Mixed group | Feedback | Keep draft text stable while composing. |
| [ContextMenu](../packages/utsuri/src/index.tsx) | context-menu | Context | Preserve the active item and dismiss nested layers in order. |
| [CopyButton](../packages/utsuri/src/index.tsx) | toast | Feedback | Keep the label and icon slot stable. [Show the result](../DESIGN.md#copy-feedback) with a check or warning. |
| [DataTable](../packages/utsuri/src/data.tsx) | table | Context | Keep the row identity through sorting and filtering. |
| [DateRangeField](../packages/utsuri/src/entry.tsx) | date-range-field | Feedback | Keep focus and the selected date distinct during navigation. |
| [Dialog](../packages/utsuri/src/index.tsx) | dialog | Context | Return focus after dismissal even if entry is interrupted. |
| [DisabledProvider](../packages/utsuri/src/disabled.tsx) | Mixed group | Static | Pass context through without adding a visual layer. |
| [Divider](../packages/utsuri/src/index.tsx) | divider | Static | Do not imply an independent click target. |
| [Drawer](../packages/utsuri/src/index.tsx) | drawer | Context | Return focus after dismissal even if entry is interrupted. |
| [DropdownMenu](../packages/utsuri/src/index.tsx) | dropdown-menu | Context | Preserve the active item and dismiss nested layers in order. |
| [DualAxesChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [EmptyState](../packages/utsuri/src/display.tsx) | empty-state | Static | Leave recovery actions visible. |
| [Field](../packages/utsuri/src/controls.tsx) | form | Feedback | Keep errors and disabled state legible through updates. |
| [Fieldset](../packages/utsuri/src/index.tsx) | fieldset | Feedback | Keep errors and disabled state legible through updates. |
| [FileDropZone](../packages/utsuri/src/entry.tsx) | file-drop-zone | Feedback | Preserve an accessible picker alongside drag feedback. |
| [Form](../packages/utsuri/src/index.tsx) | form | Feedback | Keep errors and disabled state legible through updates. |
| [FunnelChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [GaugeChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [HeatmapChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [Icon](../packages/utsuri/src/icons/react.tsx) | icon | Static | Do not imply an independent click target. |
| [InlineFeedback](../packages/utsuri/src/feedback.tsx) | toast | Feedback | Keep a readable status after replacement. |
| [Input](../packages/utsuri/src/index.tsx) | input | Feedback | Keep caret, composition and focus stable during edits. |
| [LineChart](../packages/utsuri/src/charts.tsx) | charts | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [Link](../packages/utsuri/src/link.tsx) | Mixed group | Feedback | Retain link identity and focus during navigation. |
| [Localization](../packages/utsuri/src/localization.tsx) | Mixed group | Static | Pass context through without adding a visual layer. |
| [MenuItemContent](../packages/utsuri/src/index.tsx) | Mixed group | Static | Do not imply an independent click target. |
| [Menubar](../packages/utsuri/src/index.tsx) | menubar | Context | Preserve the active item and dismiss nested layers in order. |
| [Meter](../packages/utsuri/src/controls.tsx) | meter | Feedback | Keep the leading edge and value consistent across direction changes. |
| [MetricTile](../packages/utsuri/src/charts.tsx) | Chart group | Context | Expose the final value independently of the reel. |
| [NavigationMenu](../packages/utsuri/src/controls.tsx) | navigation-menu | Context | Preserve the active item and dismiss nested layers in order. |
| [NumberField](../packages/utsuri/src/controls.tsx) | number-field | Feedback | Keep caret, composition and focus stable during edits. |
| [OTPField](../packages/utsuri/src/controls.tsx) | otp-field | Feedback | Keep caret, composition and focus stable during edits. |
| [Pagination](../packages/utsuri/src/data.tsx) | pagination | Feedback | Identify the active page without motion. |
| [PieChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [Popover](../packages/utsuri/src/index.tsx) | popover | Context | Allow dismissal before entry finishes. |
| [PreviewCard](../packages/utsuri/src/controls.tsx) | preview-card | Context | Allow dismissal before entry finishes. |
| [Progress](../packages/utsuri/src/progress.tsx) | progress | Feedback | Keep the leading edge and value consistent across direction changes. |
| [RadarChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [RadioGroup](../packages/utsuri/src/index.tsx) | radio-group | Static | Let each control own its feedback. |
| [RollingNumber](../packages/utsuri/src/charts.tsx) | Mixed group | Context | Expose the final value independently of the reel. |
| [SankeyChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [ScatterChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [ScrollArea](../packages/utsuri/src/controls.tsx) | scroll-area | Feedback | Keep focus and native scrolling usable when fades disappear. |
| [SearchInput](../packages/utsuri/src/input-intelligence.tsx) | Mixed group | Feedback | Keep caret, composition and focus stable during edits. |
| [SegmentedControl](../packages/utsuri/src/index.tsx) | segmented-control | Context | Retarget the indicator without delaying selection. |
| [Select](../packages/utsuri/src/index.tsx) | select | Context | Keep the active option visible as the list changes. |
| [SidebarShell](../packages/utsuri/src/index.tsx) | Mixed group | Context | Keep the toggle reachable across responsive changes. |
| [SizeMorph](../packages/utsuri/src/index.tsx) | Mixed group | Context | Retarget changing content without clipping the final size. |
| [Skeleton](../packages/utsuri/src/display.tsx) | progress | Feedback | Keep placeholder dimensions after shimmer ends. |
| [Slider](../packages/utsuri/src/index.tsx) | slider | Feedback | Show the current value while dragging and stepping. |
| [Sparkline](../packages/utsuri/src/charts.tsx) | Mixed group | Static | Retain the data shape without continuous motion. |
| [Swap](../packages/utsuri/src/swap.tsx) | Mixed group | Context | Expose only the current replacement to readers. |
| [Switch](../packages/utsuri/src/index.tsx) | switch | Context | Reverse the thumb without losing the checked state. |
| [Tabs](../packages/utsuri/src/index.tsx) | tabs | Context | Retarget the indicator without delaying selection. |
| [Tag](../packages/utsuri/src/display.tsx) | badge | Feedback | Keep any removal action distinguishable from the label. |
| [TagInput](../packages/utsuri/src/entry.tsx) | tag-input | Feedback | Keep caret, composition and focus stable during edits. |
| [Timeline](../packages/utsuri/src/display.tsx) | timeline | Static | Preserve chronological reading order. |
| [TimelineItem](../packages/utsuri/src/display.tsx) | timeline | Static | Preserve chronological reading order. |
| [ToastViewport](../packages/utsuri/src/feedback.tsx) | toast | Context | Keep announcements independent of entrance and exit. |
| [Toggle](../packages/utsuri/src/controls.tsx) | icon | Feedback | Show checked or pressed state without movement. |
| [ToggleGroup](../packages/utsuri/src/controls.tsx) | toggle-group | Static | Let each control own its feedback. |
| [Toolbar](../packages/utsuri/src/controls.tsx) | toolbar | Static | Let each control own its feedback. |
| [ToolbarButton](../packages/utsuri/src/controls.tsx) | toolbar | Feedback | Show checked or pressed state without movement. |
| [Tooltip](../packages/utsuri/src/index.tsx) | popover | Context | Allow dismissal before entry finishes. |
| [TreeView](../packages/utsuri/src/tree.tsx) | tree-view | Context | Preserve the active node across branch expansion. |
| [TreemapChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
| [UploadQueue](../packages/utsuri/src/upload-queue.tsx) | upload-queue | Feedback | Keep cancellation, retry and progress available. |
| [VirtualList](../packages/utsuri/src/data.tsx) | virtual-list | Static | Avoid entrance effects on recycled rows. |
| [WaterfallChart](../packages/utsuri/src/charts.tsx) | Chart group | Context | Preserve labels, keyboard targets and final values without a reveal. |
