# Component boundary review

This review covers the changes from [the inline menu fix](https://github.com/VdustR/utsuri/commit/493722998aa987612c96f19a682fdc488fe119ba). It describes the tested build and does not certify accessibility conformance.

## What changed

- The [menu surface test](../apps/browser-tests/verify-menu-scroll.mjs) adds short menu and option surfaces without site-specific classes, sends a wheel gesture over a real button in Chromium, then grows the content. The old test passed even when a new inline menu blocked the page. The new menu test timed out with both stylesheet entries before the fix. The catalog now checks vertical containment even when no scrollbar is visible, including clipped overflow. The surface now hands scrolling to its parent and grows with its rows. Only real menu and choice popups set the boundary that activates the height limit. Existing custom popups using internal classes need to declare their own boundary.
- The [embedded host test](../apps/browser-tests/verify-embedded.mjs) caught automatic optics writing the document preference and indicator opacity during a local mount. An explicit engine setting still controls its root. A segmented control now follows its own canvas, including when the user changes motion preferences.
- The catalog distinguishes custom compositions from supported options. A label with a check mark does not implement checkbox interaction. A long list of options does not turn on virtualization automatically. See [embedded overlay guidance](layout-and-composition.md#choose-what-an-embedded-overlay-can-affect).

## Evidence and limits

The inventory starts from React component values in the [root exports](../packages/utsuri/api.json), including the Base UI Form re-export. It cross-checks JSX tags in all 56 [Usage examples](../apps/site/src/data/components.ts), [additional control examples](../apps/site/src/data/controlDocs.ts), the [live catalog](../apps/site/src/components/ComponentShowcase.tsx), templates and [composition owners](../packages/utsuri/test/coverage.test.ts). Types, hooks, providers used only as internal contexts, constants and non-React factories are outside the component count.

- **Mount** means the component occurs directly in a Usage sample. There are 62 distinct component names across these samples, including children. The [example tests](../packages/utsuri/test/examples.test.ts) compile the snippets. A separate Chrome run rendered each sample with callback props as needed at 390 × 740, switched the host from RTL to LTR and unmounted it. The run used ordinary DOM with no reset and a shadow root with adopted styles and Localization. It checked rendering errors, focus, page offset, document width, root styles and portal cleanup. It did not assert every localized string or animation.
- **Group** means one of 27 additional exports mounted in two supplemental compositions under the same conditions. One used [the chart fixture](../apps/browser-tests/src/charts.tsx). The other combined the remaining helpers, including Chart with a TanStack bar definition, a disabled button, labeled inputs and a container-scoped sidebar. These are group-level results. The sample column points to existing site usage where available. Chart, DisabledProvider and Localization had no direct JSX usage in the live catalog or templates.
- **Open** adds keyboard opening, Escape, focus return, reopening and unmount while open in both roots. The 15 popup paths restored body overflow and removed their portals. **Limit** identifies ContextMenu. Its portal stayed in the shadow root, but the document still locked while open. Base UI 1.9.0 omits the modal option from ContextMenu.Root. Use DropdownMenu in a configured shadow root when the page must keep scrolling. Forcing the body unlocked could break concurrent dialogs.
- **Pass** means the stated checks passed. **Fixed** includes shared implementation fixes. **Guidance** marks corrected catalog instructions. The ownership column records static review, not an assertion that every event path ran. See the [catalog interaction checks](../scripts/verify-controls.ts) and [browser suite](../apps/browser-tests/verify.mjs) for additional behavior. The Chrome matrix was a separate audit. The three-engine Pages suite exercises selected paths. Physical touch hardware, screen readers, external uploads and every host CSS combination were outside this review.

ToastViewport created a temporary document portal in ordinary DOM. ScrollArea left a shared Base UI scrollbar stylesheet inside the shadow root after unmount. Neither left a document lock or an interactive node behind.

A separate CSS-only check used a 140 px wheel input with both stylesheet entries. Bare select content also blocked the wheel and clipped long content before the fix. Popover, command and sidebar surfaces in normal flow handed the gesture to the page. Dialog and drawer classes produced fixed overlays as designed. These private selectors are unsuitable for inline examples.

## Internal composition

These implementation functions do not have public root exports. They are reviewed through their owners. Do not import them from source or copy their classes as an API.

| Internal function | Public owner | Review boundary |
| --- | --- | --- |
| ChoiceField | Select, Combobox | Option lookup, anchored list and filter |
| Overlay, DialogSurface | Dialog, AlertDialog, Drawer, CommandPalette | Portal, focus return and backdrop scope |
| MenuPopup | DropdownMenu, ContextMenu, Menubar | Containment on the positioned popup |
| CalendarBody, DateSelection | Calendar | Day navigation and selection modes |
| FilePicker | FileDropZone, UploadQueue | Picker focus and file delivery |
| Notifications | ToastViewport | Subscription and portal lifetime |
| ChartFrame | Chart presets | Legend, marks and focus |
| ActionLabel, IndicatorSlot | Actions and choice rows | Reserved space and presentation |

## Public component matrix

| Component and source | Usage slug or composition | Chrome | Result | Ownership reviewed |
| --- | --- | --- | --- | --- |
| [Accordion](../packages/utsuri/src/index.tsx) | accordion | Mount | Pass | Disclosure state and panel height belong to each item. |
| [AlertDialog](../packages/utsuri/src/index.tsx) | alert-dialog | Open | Pass | The dialog owns initial focus and destructive confirmation. |
| [Autocomplete](../packages/utsuri/src/controls.tsx) | autocomplete | Open | Fixed | The input owns typed text and opens an anchored suggestion list. |
| [Avatar](../packages/utsuri/src/display.tsx) | badge, avatar | Mount | Pass | Image and fallback share one local footprint. |
| [Badge](../packages/utsuri/src/display.tsx) | badge | Mount | Pass | Status text is inline and does not establish a focus target. |
| [BarChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The plot owns marks and its accessible data view. |
| [Breadcrumb](../packages/utsuri/src/index.tsx) | breadcrumb | Mount | Pass | Link destinations and the current item have separate semantics. |
| [Button](../packages/utsuri/src/index.tsx) | button, form | Mount | Fixed | The control handles activation and pending state. Automatic optics must leave the host untouched. |
| [ButtonGroup](../packages/utsuri/src/index.tsx) | Group · ButtonShowcase | Group | Fixed | Group optics own the shared canvas while child buttons retain activation. |
| [Calendar](../packages/utsuri/src/calendar.tsx) | calendar | Mount | Pass | The calendar owns day navigation, disabled dates and selection. |
| [Callout](../packages/utsuri/src/display.tsx) | Group · ProgressShowcase | Group | Pass | Message content stays in document flow. |
| [Card](../packages/utsuri/src/index.tsx) | card | Mount | Fixed | Ambient decoration does not imply a clickable surface. |
| [Chart](../packages/utsuri/src/charts.tsx) | No catalog JSX | Group | Pass | The caller supplies a TanStack definition, dimensions and accessible label. |
| [ChartStreamBar](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The caller supplies the stream and owns its data lifecycle. |
| [Checkbox](../packages/utsuri/src/index.tsx) | checkbox | Mount | Pass | The labeled control owns checked state and form participation. |
| [CheckboxGroup](../packages/utsuri/src/controls.tsx) | checkbox-group | Mount | Pass | Options share a field name and group label. |
| [Collapsible](../packages/utsuri/src/controls.tsx) | collapsible | Mount | Pass | The trigger owns disclosure and the caller chooses whether to keep children mounted. |
| [ColorPicker](../packages/utsuri/src/index.tsx) | color-picker | Open | Pass | Selection and text entry share one color value. |
| [Combobox](../packages/utsuri/src/index.tsx) | combobox | Open | Fixed | ChoiceField separates filtering from selection. |
| [CommandPalette](../packages/utsuri/src/index.tsx) | command-palette | Open | Guidance | The shortcut listens on the window by default or the configured shadow root. Hosts can disable binding. |
| [ComposerInput](../packages/utsuri/src/input-intelligence.tsx) | Group · templates/TeamChatTemplate | Group | Pass | Enter delegates to the enclosing form and respects composition. |
| [ContextMenu](../packages/utsuri/src/index.tsx) | context-menu | Open | Limit | The popup bounds its own list. The modal primitive can still lock document scrolling inside a shadow root. |
| [CopyButton](../packages/utsuri/src/index.tsx) | toast | Mount | Pass | Clipboard writes require activation. The button owns feedback timing. |
| [DataTable](../packages/utsuri/src/data.tsx) | table | Mount | Pass | Sorting and pagination belong to the table. Virtualization is opt-in. |
| [DateRangeField](../packages/utsuri/src/entry.tsx) | date-range-field | Mount | Pass | The field owns the two endpoints and calendar entry. |
| [Dialog](../packages/utsuri/src/index.tsx) | dialog | Open | Guidance | The scope chooses backdrop positioning and document lock policy. |
| [DisabledProvider](../packages/utsuri/src/disabled.tsx) | No catalog JSX | Group | Pass | Disabled state propagates to the React subtree. |
| [Divider](../packages/utsuri/src/index.tsx) | divider | Mount | Pass | The separator stays in flow with its own label. |
| [Drawer](../packages/utsuri/src/index.tsx) | drawer | Open | Guidance | A contained drawer needs a positioned ancestor. The overlay owns focus. |
| [DropdownMenu](../packages/utsuri/src/index.tsx) | dropdown-menu | Open | Fixed | MenuPopup owns the height limit and scroll boundary. Item content supplies no checkbox behavior. |
| [DualAxesChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Axis labels belong to the two plotted series. |
| [EmptyState](../packages/utsuri/src/display.tsx) | empty-state | Mount | Pass | The caller supplies any action and owns its result. |
| [Field](../packages/utsuri/src/controls.tsx) | form, field, fieldset | Mount | Pass | The wrapper associates label, description and error with the input. |
| [Fieldset](../packages/utsuri/src/index.tsx) | fieldset | Mount | Pass | The group owns its legend and disabled state. |
| [FileDropZone](../packages/utsuri/src/entry.tsx) | file-drop-zone | Mount | Pass | FilePicker owns browse focus and drop handling. |
| [Form](../packages/utsuri/src/index.tsx) | form | Mount | Pass | Base UI provides form semantics. The application handles submission. |
| [FunnelChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The plot owns stage labels and values. |
| [GaugeChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The label and value describe the gauge within its plot. |
| [HeatmapChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Cell coordinates and focus belong to the plot. |
| [Icon](../packages/utsuri/src/icons/react.tsx) | icon | Mount | Pass | The icon follows its surrounding control's selection state. |
| [InlineFeedback](../packages/utsuri/src/feedback.tsx) | toast | Mount | Pass | Status updates stay near the invoking control. |
| [Input](../packages/utsuri/src/index.tsx) | input, form, field, fieldset | Mount | Guidance | The field handles native edits and optional Enter commits. |
| [LineChart](../packages/utsuri/src/charts.tsx) | charts | Mount | Pass | Series selection and point focus belong to the chart. |
| [Link](../packages/utsuri/src/link.tsx) | Group · InputShowcase | Group | Pass | Availability determines whether the anchor can navigate. |
| [Localization](../packages/utsuri/src/localization.tsx) | No catalog JSX | Group | Pass | The supplied root scopes portal placement, language observation and optics. |
| [MenuItemContent](../packages/utsuri/src/index.tsx) | Group · DropdownMenuShowcase | Group | Guidance | The label and check are presentation. The parent supplies roles and event handling. |
| [Menubar](../packages/utsuri/src/index.tsx) | menubar | Open | Fixed | The bar manages navigation and delegates each popup to DropdownMenu. |
| [Meter](../packages/utsuri/src/controls.tsx) | meter | Mount | Pass | Range geometry follows the value and reading direction. |
| [MetricTile](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The tile owns its number and optional sparkline. |
| [NavigationMenu](../packages/utsuri/src/controls.tsx) | navigation-menu | Open | Fixed | The navigation popup owns its own height limit and boundary. |
| [NumberField](../packages/utsuri/src/controls.tsx) | number-field | Mount | Pass | The labeled control owns stepping and numeric input. |
| [OTPField](../packages/utsuri/src/controls.tsx) | otp-field | Mount | Pass | The field groups digits into one code. |
| [Pagination](../packages/utsuri/src/data.tsx) | pagination | Mount | Pass | The application supplies the page change handler. |
| [PieChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The plot owns slice labels and values. |
| [Popover](../packages/utsuri/src/index.tsx) | popover | Open | Pass | The trigger anchors an independent popup. |
| [PreviewCard](../packages/utsuri/src/controls.tsx) | preview-card | Open | Pass | The anchor owns navigation and the preview uses a separate portal. |
| [Progress](../packages/utsuri/src/progress.tsx) | progress | Mount | Pass | Fill changes follow value updates independently of direction. |
| [RadarChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Labels and series share the same axis order. |
| [RadioGroup](../packages/utsuri/src/index.tsx) | radio-group | Mount | Pass | The group owns single selection and keyboard navigation. |
| [RollingNumber](../packages/utsuri/src/charts.tsx) | Group · templates/AiChatTemplate | Group | Pass | The number owns its trend timer and clears it on cleanup. |
| [SankeyChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Nodes and links share a local chart model. |
| [ScatterChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Point focus stays in the plotted series. |
| [ScrollArea](../packages/utsuri/src/controls.tsx) | scroll-area | Mount | Pass | Vertical scrolling hands off by default. Independent panes opt into containment. |
| [SearchInput](../packages/utsuri/src/input-intelligence.tsx) | Group · InputShowcase | Group | Pass | Composition delays search updates until text commits. |
| [SegmentedControl](../packages/utsuri/src/index.tsx) | segmented-control | Mount | Fixed | The local canvas controls the fallback indicator even as motion preferences change. |
| [Select](../packages/utsuri/src/index.tsx) | select | Open | Fixed | The trigger opens a bounded list of supplied options. |
| [SidebarShell](../packages/utsuri/src/index.tsx) | Group · templates/TeamChatTemplate | Group | Pass | Container scope measures local width and separates mobile from desktop state. |
| [SizeMorph](../packages/utsuri/src/index.tsx) | Group · ButtonShowcase | Group | Pass | Measurement applies to the chosen axis of the wrapper. |
| [Skeleton](../packages/utsuri/src/display.tsx) | progress | Mount | Pass | Placeholder dimensions come from the caller. |
| [Slider](../packages/utsuri/src/index.tsx) | slider | Mount | Pass | Pointer and keyboard input update the local range. |
| [Sparkline](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | Compact marks stay within the provided dimensions. |
| [Swap](../packages/utsuri/src/swap.tsx) | Group · ButtonShowcase | Group | Pass | The wrapper reserves label space during replacement. |
| [Switch](../packages/utsuri/src/index.tsx) | switch | Mount | Pass | Checked state drives the thumb and form value. |
| [Tabs](../packages/utsuri/src/index.tsx) | tabs | Mount | Pass | The list manages horizontal overflow separately from panel focus. |
| [Tag](../packages/utsuri/src/display.tsx) | badge | Mount | Pass | Text and tone stay within the inline tag. |
| [TagInput](../packages/utsuri/src/entry.tsx) | tag-input | Mount | Pass | The input owns composition, removal focus and duplicate feedback. |
| [Timeline](../packages/utsuri/src/display.tsx) | timeline | Mount | Pass | The ordered list owns the sequence of events. |
| [TimelineItem](../packages/utsuri/src/display.tsx) | timeline | Mount | Pass | Each list item retains its own content. |
| [ToastViewport](../packages/utsuri/src/feedback.tsx) | toast | Mount | Pass | Subscriptions belong to the client. The notification portal disappears on unmount. |
| [Toggle](../packages/utsuri/src/controls.tsx) | icon, toggle | Mount | Pass | Pressed state belongs to the button. |
| [ToggleGroup](../packages/utsuri/src/controls.tsx) | toggle-group | Mount | Pass | The group owns selection among related actions. |
| [Toolbar](../packages/utsuri/src/controls.tsx) | toolbar | Mount | Pass | The toolbar coordinates focus across its children. |
| [ToolbarButton](../packages/utsuri/src/controls.tsx) | toolbar | Mount | Pass | Toolbar context supplies navigation within the group. |
| [Tooltip](../packages/utsuri/src/index.tsx) | popover, tooltip | Open | Pass | The hint belongs to the trigger without replacing its action. |
| [TreeView](../packages/utsuri/src/tree.tsx) | tree-view | Mount | Pass | Tree navigation moves focus between visible nodes. |
| [TreemapChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The chart owns nested rectangle layout. |
| [UploadQueue](../packages/utsuri/src/upload-queue.tsx) | upload-queue | Mount | Pass | The queue coordinates local files and cancellation. The application supplies transport. |
| [VirtualList](../packages/utsuri/src/data.tsx) | virtual-list | Mount | Guidance | Only the visible range renders. The caller supplies measurements and item content. |
| [WaterfallChart](../packages/utsuri/src/charts.tsx) | Group · ChartsShowcase | Group | Pass | The plot calculates cumulative positions within its own bounds. |
