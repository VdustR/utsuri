import { controlDocs } from "./controlDocs";
export type ComponentCategory = "general" | "navigation" | "data-entry" | "data-display" | "feedback";

export interface ComponentVariantDoc {
  name: string;
  usage: string;
}

export interface ComponentDoc {
  slug: string;
  name: string;
  category: ComponentCategory;
  optics: "ambient" | "interactive" | "morph" | "none";
  summary: string;
  variants: ComponentVariantDoc[];
  useCases: {
    whenToUse: string[];
    whenNotToUse: string[];
  };
  a11y: string[];
  example: string;
}

export const CATEGORY_ORDER: readonly ComponentCategory[] = [
  "general",
  "navigation",
  "data-entry",
  "data-display",
  "feedback",
];

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  general: "General & Layout",
  navigation: "Navigation",
  "data-entry": "Data Entry",
  "data-display": "Data Display",
  feedback: "Feedback & Overlays",
};

export const COMPONENT_DOCS: ComponentDoc[] = [
  // 1. General & Layout
  {
    slug: "button",
    name: "Button",
    category: "general",
    optics: "interactive",
    summary: "Use a button to run an action, like saving a draft. Use a link to open another page.",
    variants: [
      { name: "primary", usage: "The main action in a group, such as saving changes." },
      { name: "default", usage: "Secondary actions alongside primary controls." },
      { name: "ghost", usage: "Low-emphasis toolbar or inline dismissal actions (no WebGL2 slot)." },
      { name: "warning", usage: "Cautionary actions use the warning swatch with contrasting text." },
      { name: "danger", usage: "Destructive actions use the danger swatch with contrasting text." },
      {
        name: "pending",
        usage:
          "Keep the button focusable and prevent repeat activation. Pair it with useActionFeedback for local status.",
      },
      {
        name: "ButtonGroup (joined)",
        usage: "Joins related icon or action buttons under ONE continuous Studio Specular optical canvas.",
      },
      {
        name: "Split Button + Dropdown",
        usage: "Pairs a primary action with a DropdownMenu trigger inside ButtonGroup.",
      },
      {
        name: "Icon-Swap",
        usage:
          "Pure CSS @starting-style micro-rotation when toggling icon state (e.g. Copy → Check, Auto → Dark → Light).",
      },
    ],
    useCases: {
      whenToUse: [
        "Submitting forms, confirming dialogs, or triggering state changes.",
        "Limit each visual group to one Primary button for clear hierarchy.",
      ],
      whenNotToUse: ["Navigating between routes — use a semantic <a> link."],
    },
    a11y: [
      "Standard buttons are 36px tall and expand to at least 44px for coarse pointers.",
      ":hover guarded by @media (hover: hover) to prevent sticky hover on touch devices.",
      "Transparent borders preserve visible button edges in Windows forced-colors mode.",
    ],
    example: `import { Button } from "utsuri";

export function Example() {
  return <>
    <Button variant="primary">Save Changes</Button>
    <Button variant="warning">Overwrite</Button>
    <Button variant="danger">Delete</Button>
  </>;
}`,
  },
  {
    slug: "icon",
    name: "Icon",
    category: "general",
    optics: "none",
    summary:
      "Use an outline at rest and a filled shape for a lasting selection. Utsuri chooses the weight from the control state when the icon has a suitable filled form.",
    variants: [
      {
        name: "Regular",
        usage:
          "Default for commands, inactive choices and disclosure arrows. Hover and focus preserve the shape.",
      },
      {
        name: "Fill",
        usage:
          "Automatic for supported icons in pressed toggles, selected tabs, active menu items and the current page.",
      },
      { name: "Bold", usage: "Use for a small check inside a checkbox or menu." },
      { name: "Duotone", usage: "Reserve for illustrations outside interactive controls." },
    ],
    useCases: {
      whenToUse: [
        "Pass an icon name to Tabs, ToggleGroup or SegmentedControl. Keep the text label.",
        "For native links and static SVG, pass selected from the same condition as aria-current.",
      ],
      whenNotToUse: [
        "Keep arrows, close buttons and status symbols independent of selection.",
        "Set an explicit weight only for a fixed specimen or a deliberate exception.",
      ],
    },
    a11y: [
      "Keep toggle labels stable. Name icon-only controls and hide decorative icons from assistive technology.",
      "Pair fill with the semantic state and a visible control cue. Check contrast against the actual surface.",
    ],
    example: `import { Icon, Toggle } from "utsuri";

export function Example() {
  return (
    <Toggle>
      <Icon name="push-pin" /> Pin
    </Toggle>
  );
}`,
  },
  {
    slug: "card",
    name: "Card",
    category: "general",
    optics: "ambient",
    summary:
      "Quiet ambient container with tonal surface separation and hover-only specular response — never click ripples.",
    variants: [
      { name: "default", usage: "Standard elevated surface (--ut-surface) with hairline border." },
      {
        name: "concentric",
        usage: "Tightly nested frame whose outer radius auto-computes from inner + padding.",
      },
    ],
    useCases: {
      whenToUse: ["Grouping related metrics, settings, or previews into distinct visual frames."],
      whenNotToUse: [
        "Do not make static ambient cards pretend to be clickable buttons (Affordance Honesty).",
      ],
    },
    a11y: ["min-inline-size: 0 and overflow-wrap: anywhere prevent long strings from breaking grid tracks."],
    example: `import { Card } from "utsuri";

export function Example() {
  return (
    <Card>
      <h3>Title</h3>
      <p>Ambient surface content.</p>
    </Card>
  );
}`,
  },
  {
    slug: "divider",
    name: "Divider",
    category: "general",
    optics: "none",
    summary:
      "Hairline structural separator supporting horizontal & vertical orientation, dashed/fade treatments, and inline section labels.",
    variants: [
      {
        name: "solid / dashed / fade",
        usage: "Choose subtle solid hairlines, dashed technical boundaries, or optical fade-to-edge rules.",
      },
      {
        name: 'orientation="vertical"',
        usage: "Inline separator between toolbar actions or metadata badges.",
      },
      {
        name: "labeled (start / center / end)",
        usage: "Section headers or authentication form splits (e.g. 'Or continue with').",
      },
    ],
    useCases: {
      whenToUse: ["Separating distinct sections inside cards, drawers, forms, or inline action toolbars."],
      whenNotToUse: [
        "When whitespace alone already communicates grouping clearly — avoid over-dividing dense layouts.",
      ],
    },
    a11y: [
      'Horizontal dividers render native <hr>; vertical and labeled dividers emit role="separator" with explicit aria-orientation.',
    ],
    example: `import { Divider } from "utsuri";

export function Example() {
  return <>
    <Divider variant="fade" />
    <Divider label="Or continue with" />
    <Divider orientation="vertical" />
  </>;
}`,
  },
  {
    slug: "accordion",
    name: "Accordion",
    category: "general",
    optics: "none",
    summary: "Vertically stacked disclosure sections for FAQs, grouped settings, and progressive detail.",
    variants: [
      { name: "single (default)", usage: "One expanded section at a time for focused reading." },
      { name: "multiple", usage: "Allows comparing multiple sections simultaneously." },
      {
        name: 'flush (variant="flush")',
        usage: "Borderless editorial FAQ style separated by subtle horizontal hairlines.",
      },
      { name: "disabled / badge", usage: "Per-item disabled state and trailing status badge metadata." },
      {
        name: "keepMounted",
        usage:
          "Preserve local edits while a panel is hidden. Hidden fields stay mounted, so exclude inactive inputs from submission.",
      },
    ],
    useCases: {
      whenToUse: ["Organizing secondary configuration or dense documentation into scannable headings."],
      whenNotToUse: ["Hiding critical primary actions or short content that fits cleanly on screen."],
    },
    a11y: [
      "ArrowUp / ArrowDown moves between headers; Enter / Space toggles disclosure.",
      "Header text wraps gracefully without squeezing the chevron indicator.",
    ],
    example: `import { Accordion } from "utsuri";

export function Example() {
  return <>
    <Accordion defaultValue={["arch"]} items={[{ value: "arch", title: "Architecture", content: "..." }]} />
  </>;
}`,
  },

  // 2. Navigation
  {
    slug: "tabs",
    name: "Tabs",
    category: "navigation",
    optics: "ambient",
    summary:
      "Horizontal Continuous Light Plane views with shared pointer spotlight, vertical fade-to-edge seams, and a gliding 2px accent horizon indicator.",
    variants: [
      {
        name: "horizontal (default)",
        usage:
          "Switch between sibling content panels with a gliding accent light wash and 2px bottom horizon bar.",
      },
      {
        name: "keepMounted",
        usage:
          "Preserve local edits while a panel is hidden. Hidden fields stay mounted, so exclude inactive inputs from submission.",
      },
    ],
    useCases: {
      whenToUse: ["Switching between peer views of the same entity (Overview, Tokens, Optics)."],
      whenNotToUse: ["Mutually exclusive form values — use SegmentedControl or RadioGroup instead."],
    },
    a11y: [
      "ArrowLeft / ArrowRight / Home / End keyboard navigation.",
      "Automatic CSS fallback via --active-tab-* when WebGL2 is unavailable or reduced-motion is enabled.",
    ],
    example: `import { Tabs } from "utsuri";

export function Example() {
  return (
    <Tabs aria-label="Sections" items={[{ value: "overview", label: "Overview", content: "Summary" }, { value: "details", label: "Details", content: "Details" }]} />
  );
}`,
  },
  {
    slug: "segmented-control",
    name: "Segmented Control",
    category: "navigation",
    optics: "morph",
    summary: "Compact single-choice control with a liquid-morph capsule and native form participation.",
    variants: [
      {
        name: "2–4 segments",
        usage: "Ideal for switching view modes, polarities, or compact filter states.",
      },
    ],
    useCases: {
      whenToUse: ["2 to 4 short, mutually exclusive options visible at once."],
      whenNotToUse: ["5+ options or long labels — use Select instead."],
    },
    a11y: [
      "Single tab stop with ArrowLeft / ArrowRight roving focus.",
      "Long labels wrap within equal columns. Keep option names short for narrow screens.",
    ],
    example: `import { SegmentedControl } from "utsuri";

export function Example() {
  return <>
    <SegmentedControl defaultValue="normal" aria-label="Mode" options={[{ value: "compact", label: "Compact" }, { value: "normal", label: "Normal" }]} />
  </>;
}`,
  },
  {
    slug: "dropdown-menu",
    name: "Dropdown Menu",
    category: "navigation",
    optics: "interactive",
    summary:
      "Anchored list of actions with keyboard navigation, shortcut hints, separators, and destructive item styling.",
    variants: [
      { name: "default item", usage: "Standard action with optional monospace shortcut." },
      { name: "danger item", usage: "Destructive action separated by a hairline divider." },
      {
        name: "Custom composition with groups and checkboxes",
        usage:
          "MenuItemContent draws the label and check. The example manages selection and supplies checkbox semantics.",
      },
      {
        name: "Custom submenu",
        usage: "The example tracks pointer movement between panels to keep the submenu open.",
      },
      {
        name: "Custom search with VirtualList",
        usage: "The example filters 5,000 actions and gives the results their own scroll area.",
      },
    ],
    useCases: {
      whenToUse: ["Grouping secondary row or toolbar actions to keep the primary bar uncluttered."],
      whenNotToUse: ["Picking a persistent form value — use Select instead."],
    },
    a11y: ["ArrowUp / ArrowDown / Home / End navigation, Escape dismisses and restores trigger focus."],
    example: `import { DropdownMenu, useActionFeedback } from "utsuri";

export function Example() {
  const { copy, feedback } = useActionFeedback(["Copying…", "Copied", "Copy failed"]);
  const onSelect = () => void copy("var(--ut-link)");
  return <>
    <DropdownMenu trigger="Actions ▾" items={[{ id: "copy", label: "Copy", shortcut: "⌘C", onSelect }]} />
    {feedback}
  </>;
}`,
  },
  {
    slug: "command-palette",
    name: "Command Palette",
    category: "navigation",
    optics: "none",
    summary:
      "Keyboard-first modal search bar with fast 110ms entrance, instant filtering, and CJK IME support.",
    variants: [
      {
        name: "global shortcut (bindShortcut)",
        usage:
          "By default, ⌘K or Ctrl+K opens the palette outside editable fields. A ShadowRoot limits the shortcut to that root. Set bindShortcut={false} when the host owns the shortcut.",
      },
    ],
    useCases: {
      whenToUse: [
        "Power-user navigation, quick theme switching, and invoking actions without leaving the keyboard.",
      ],
      whenNotToUse: ["Simple single-field form selection — use Combobox instead."],
    },
    a11y: [
      "Automatically focuses search input on open; Escape closes and restores focus.",
      "Scroll-driven overflow fade on long command lists.",
    ],
    example: `import { CommandPalette, useActionFeedback } from "utsuri";

export function Example() {
  const action = useActionFeedback();
  return <>
    {action.feedback}
    <CommandPalette trigger="Commands" actions={[{ value: "save", label: "Save", onSelect: () => action.report("Draft saved in this demo.") }]} />
  </>;
}`,
  },
  {
    slug: "pagination",
    name: "Pagination",
    category: "navigation",
    optics: "none",
    summary: "Accessible page navigation landmark with tabular-nums alignment and keyboard support.",
    variants: [
      {
        name: "numbered pages",
        usage:
          "Show neighboring page numbers and mark skipped ranges with an ellipsis. Previous and Next move by one page.",
      },
      {
        name: "compact",
        usage:
          "Type a page number and press Enter to jump. Escape or leaving the field restores the current page.",
      },
    ],
    useCases: {
      whenToUse: ["Splitting large datasets or search results into predictable, bookmarkable pages."],
      whenNotToUse: ["Small lists under 20 items where scrolling is faster."],
    },
    a11y: [
      'Marks the active page with aria-current="page" in numbered mode. The compact input identifies the total in its accessible name.',
    ],
    example: `import { Pagination } from "utsuri";

export function Example({ onPageChange }: { onPageChange: (page: number) => void }) {
  return <>
    <Pagination totalPages={5} onPageChange={onPageChange} />
  </>;
}`,
  },

  // 3. Data Entry
  {
    slug: "select",
    name: "Select",
    category: "data-entry",
    optics: "interactive",
    summary:
      "Choose one listed value with a pointer or keyboard. Named selections participate in form submission and reset.",
    variants: [
      { name: "Select", usage: "Open the list and type to move to a matching option." },
      { name: "Combobox", usage: "Use Combobox when typing should filter the available options." },
      {
        name: "hideLabel (toolbar mode)",
        usage: "Visually hides label so the trigger aligns on --ut-control-h (36px) in a toolbar.",
      },
      {
        name: "Fieldset disabled",
        usage: "Automatically inherits cascading disabled state from parent Fieldset.",
      },
    ],
    useCases: {
      whenToUse: ["Choosing one known option from a list."],
      whenNotToUse: ["2–3 binary/short options — prefer Switch, RadioGroup, or SegmentedControl."],
    },
    a11y: [
      "Use arrow keys to move, Enter to select and Escape to dismiss.",
      "The trigger grows to show the selected label on narrow screens.",
    ],
    example: `import { Select } from "utsuri";

export function Example() {
  return <>
    <Select name="theme" label="Preset" defaultValue="normal" options={[{ value: "compact", label: "Compact" }, { value: "normal", label: "Normal" }]} />
  </>;
}`,
  },
  {
    slug: "input",
    name: "Input",
    category: "data-entry",
    optics: "none",
    summary: "Form fields with themed caret color, focus-visible ring, helper hints, and error messaging.",
    variants: [
      {
        name: "Input",
        usage: "Single-line text, email, search, or numeric input on unified --ut-control-h (36px) height.",
      },
      {
        name: "Input accessories",
        usage: "Wraps leading/trailing adornments and clear buttons.",
      },
      {
        name: "PasswordInput",
        usage:
          "Adds a reveal button that keeps the caret in place. Submitting or resetting the form hides the value. Set revealLabel for tokens and other secrets.",
      },
      {
        name: "Multiline fields",
        usage: "Vertically resizable multi-line text input with aria-invalid danger border support.",
      },
      {
        name: "Field layout",
        usage: "Wraps label, control, hint, and error with consistent vertical rhythm.",
      },
      {
        name: "onCommit",
        usage: "Add an explicit Enter action without handling IME candidate keys or repeated keydown events.",
      },
      {
        name: "SearchInput",
        usage:
          "Use onValueChange to filter after composition finishes. Pass value only for external control.",
      },
      {
        name: "ComposerInput",
        usage: "Use inside a form with a submit button for chat. Shift+Enter inserts a newline.",
      },
    ],
    useCases: {
      whenToUse: ["Any free-form text entry in React forms."],
      whenNotToUse: ["Constrained choices from a known list — use Select or RadioGroup."],
    },
    a11y: [
      'Always pair <label for="..."> with matching input id.',
      "Error messages use --ut-danger alongside explicit text (never color alone).",
    ],
    example: `import { Input } from "utsuri";

export function Example() {
  return <>
    <label>Name <Input name="name" /></label>
  </>;
}`,
  },
  {
    slug: "checkbox",
    name: "Checkbox",
    category: "data-entry",
    optics: "none",
    summary: "Select individual options or show a partial selection with a dash. Press Space to toggle.",
    variants: [
      { name: "checked / unchecked", usage: "Standard boolean preference or multi-option form item." },
      {
        name: "indeterminate",
        usage:
          "Set indeterminate when some options are selected. Keep checked true only when all are selected. Update both from the selected options.",
      },
    ],
    useCases: {
      whenToUse: ["Multi-select lists or settings that take effect upon form submission."],
      whenNotToUse: ["Immediate on/off system toggles — use Switch instead."],
    },
    a11y: ["Wrapped in <label> for large clickable hit target; Space toggles state."],
    example: `import { Checkbox } from "utsuri";

export function Example() {
  return <>
    <Checkbox label="Sync OS theme" />
  </>;
}`,
  },
  {
    slug: "radio-group",
    name: "Radio Group",
    category: "data-entry",
    optics: "none",
    summary: "Single-choice vertical group with roving arrow-key navigation and native form participation.",
    variants: [
      { name: "vertical stack (default)", usage: "Clear scannable options with full descriptive labels." },
    ],
    useCases: {
      whenToUse: [
        "2 to 5 mutually exclusive choices where seeing all descriptions at once helps decision making.",
      ],
      whenNotToUse: ["More than 5 options — use Select instead."],
    },
    a11y: ["Single tab stop; ArrowUp / ArrowDown switches selection automatically."],
    example: `import { RadioGroup } from "utsuri";

export function Example() {
  return <>
    <RadioGroup name="density" defaultValue="compact" aria-label="Density" options={[{ value: "compact", label: "Compact" }, { value: "normal", label: "Normal" }]} />
  </>;
}`,
  },
  {
    slug: "switch",
    name: "Switch",
    category: "data-entry",
    optics: "none",
    summary: "Immediate binary toggle for live preferences with smooth thumb transition.",
    variants: [{ name: "on / off", usage: "Instant settings such as optics, notifications, or auto-save." }],
    useCases: {
      whenToUse: ["Settings that apply immediately without a separate Save button."],
      whenNotToUse: ["Form fields requiring explicit submit — use Checkbox."],
    },
    a11y: ['role="switch" with aria-checked and Space/Enter toggle.'],
    example: `import { Switch } from "utsuri";

export function Example() {
  return <>
    <Switch aria-label="Enable Optics" />
  </>;
}`,
  },
  {
    slug: "slider",
    name: "Slider",
    category: "data-entry",
    optics: "none",
    summary: "Continuous or stepped range selector with live monospace readout and touch-safe dragging.",
    variants: [{ name: "single thumb", usage: "Adjusting numeric intensity, volume, or opacity." }],
    useCases: {
      whenToUse: ["Selecting an approximate value within a bounded range with instant visual feedback."],
      whenNotToUse: ["Exact arbitrary numbers (e.g. port numbers or prices) — use a numeric Input."],
    },
    a11y: [
      "Arrow keys step by `step`, PageUp/PageDown jump by `largeStep`, Home/End jump to min/max.",
      "touch-action: none prevents vertical scroll hijacking while dragging.",
    ],
    example: `import { Slider } from "utsuri";

export function Example() {
  return <>
    <Slider label="Intensity" defaultValue={50} />
  </>;
}`,
  },

  // 4. Data Display
  {
    slug: "badge",
    name: "Badge & Tag",
    category: "data-display",
    optics: "none",
    summary: "Compact status indicators, category labels, and circular user initials/portraits.",
    variants: [
      { name: "Badge", usage: "Pill-shaped status indicator (default, accent, success, danger)." },
      { name: "Tag", usage: "Rounded-rectangle metadata or taxonomy label." },
      { name: "Avatar", usage: "36px circular image or monospace initials." },
    ],
    useCases: {
      whenToUse: ["Displaying counts, verification status, or compact entity metadata."],
      whenNotToUse: ["Interactive click targets — use Button instead."],
    },
    a11y: ["Tags and badges wrap long names within their available width."],
    example: `import { Badge, Tag, Avatar } from "utsuri";

export function Example() {
  return <>
    <Badge tone="success">Verified</Badge>
    <Tag>OKLCH</Tag>
    <Avatar>UT</Avatar>
  </>;
}`,
  },
  {
    slug: "table",
    name: "Table",
    category: "data-display",
    optics: "none",
    summary:
      "Progressive data table scaling from simple rows to sticky headers/columns, TanStack sorting/filtering/multi-select, and 10,000-row virtualized workflows.",
    variants: [
      { name: "Data table", usage: "Sortable rows in a bounded scroll area." },
      {
        name: "Sticky Header & Columns",
        usage: "stickyHeader, pinned columns, density (compact/default/relaxed), and data-striped.",
      },
      {
        name: "Interactive DataTable",
        usage: "Sorting, search, Select filters, Checkbox multi-select with batch toolbar, and Pagination.",
      },
      {
        name: "Virtualized + Row Actions",
        usage: "10,000+ rows with TanStack Virtual + Sticky Header + row actions with feedback at the table.",
      },
      {
        name: "viewKey",
        usage:
          "Use a stable key per view to keep search, sorting, selection and pagination separate. Supply stable row IDs.",
      },
    ],
    useCases: {
      whenToUse: [
        "Structured tabular data, metrics, admin inventories, and high-row-count operational logs.",
      ],
      whenNotToUse: ["Single-column feeds or unstructured cards — use Virtual List or Card grid."],
    },
    a11y: [
      "Uses border-collapse: separate so sticky header/column borders never detach while scrolling.",
      "Sortable headers use native <button> controls; destructive row actions route through Cancel-first Dialog.",
    ],
    example: `import { DataTable } from "utsuri";

export function Example() {
  const rows = [{ id: "1", name: "Ada" }], columns = [{ accessorKey: "name", header: "Name" }];
  return <>
    <DataTable data={rows} columns={columns} />
  </>;
}`,
  },
  {
    slug: "charts",
    name: "Charts",
    category: "data-display",
    optics: "ambient",
    summary:
      "Direct value labels mark the latest values on lines and the tips of single-series columns. Charts use the active Utsuri palette and support live updates with TanStack Charts.",
    variants: [
      {
        name: "ChartStreamBar",
        usage:
          "Pass the result of useLiveSeries to the stream prop. Pausing keeps the latest window in memory. Resume or jump to live to display it.",
      },
      {
        name: "LineChart & DualAxesChart",
        usage:
          "Set showArea to fill under the lines. The moving average tracks the first visible series. Dual-axis charts use independent Y scales.",
      },
      {
        name: "BarChart & WaterfallChart",
        usage:
          "Single-series columns use narrow stems. Labels adapt to available space. Horizontal, grouped, stacked and waterfall charts keep full bars.",
      },
      {
        name: "PieChart, RadarChart & GaugeChart",
        usage:
          "Polar Donut/Pie with center KPI, multi-axis Radar profile, and live SLA Arc Gauge with delta badge.",
      },
      {
        name: "ScatterChart & HeatmapChart",
        usage: "Bubble correlation plots and OKLCH matrix intensity heatmaps.",
      },
      {
        name: "FunnelChart, TreemapChart & SankeyChart",
        usage: "Conversion funnels, hierarchical treemaps, and proportional flow Sankey diagrams.",
      },
      {
        name: "Sparkline & Chart",
        usage: "Tiny Line/Area/Bar KPI sparklines plus direct @tanstack/charts defineChart() escape hatch.",
      },
    ],
    useCases: {
      whenToUse: [
        "Real-time telemetry streams, live cluster utilization gauges, and analytical dashboards that must recolor instantaneously across .itermcolors palettes.",
      ],
      whenNotToUse: ["Exact row-by-row auditing — pair with DataTable."],
    },
    a11y: [
      "Tab to a chart and use the arrow keys to inspect values. Direct charts move one category at a time. Toggle series with the legend buttons.",
    ],
    example: `import { LineChart } from "utsuri";

export function Latency() {
  return (
    <LineChart aria-label="Latency" unit=" ms" labels={["Mon", "Tue", "Wed"]}
      series={[{ id: "p95", label: "p95", tone: "accent", values: [12, 15, 11] }]} />
  );
}`,
  },
  {
    slug: "timeline",
    name: "Timeline",
    category: "data-display",
    optics: "none",
    summary: "Chronological vertical activity and architecture event stream with semantic markers.",
    variants: [
      { name: "Timeline / TimelineItem", usage: "Ordered vertical event rail with aligned milestone dots." },
    ],
    useCases: {
      whenToUse: ["Deployment histories, audit logs, and step-by-step release milestones."],
      whenNotToUse: ["Tabular numeric comparisons — use Table."],
    },
    a11y: ["Uses semantic <ol> so screen readers announce sequence order."],
    example: `import { Timeline, TimelineItem } from "utsuri";

export function Example() {
  return (
    <Timeline>
      <TimelineItem>Tokens</TimelineItem>
      <TimelineItem>Colors</TimelineItem>
    </Timeline>
  );
}`,
  },

  // 5. Feedback & Overlays
  {
    slug: "breadcrumb",
    name: "Breadcrumb",
    category: "navigation",
    optics: "none",
    summary:
      "Hierarchical trail showing the user's location inside nested routes, dogfooded across all Utsuri docs pages.",
    variants: [
      {
        name: "standard trail",
        usage:
          'Shows parent links separated by subtle / dividers with aria-current="page" on the active leaf.',
      },
    ],
    useCases: {
      whenToUse: [
        "Nested documentation, file browsers, and multi-level admin routes (depth >= 2).",
        "Giving users a one-click jump back to the parent category without using the sidebar.",
      ],
      whenNotToUse: ["Flat single-level apps or multi-step linear wizards — use Tabs or a Stepper instead."],
    },
    a11y: [
      'Wrapped in <nav aria-label="Breadcrumb"> with aria-current="page" on the active item.',
      'Decorative / separators carry aria-hidden="true" so screen readers skip them.',
    ],
    example: `import { Breadcrumb } from "utsuri";

export function Example() {
  return <>
    <Breadcrumb
      items={[
        { label: "Components", href: "/components" },
        { label: "Navigation", href: "/components/navigation" },
        { label: "Breadcrumb" },
      ]}
    />
  </>;
}`,
  },
  {
    slug: "color-picker",
    name: "Color Picker",
    category: "data-entry",
    optics: "none",
    summary:
      "Concentric swatch well + monospace hex input + quick preset chips, dogfooded directly in Utsuri's .itermcolors Theme Studio.",
    variants: [
      {
        name: "swatch + hex",
        usage: "Native OS color picker / eyedropper paired with keyboard-editable #RRGGBB hex input.",
      },
      {
        name: "with presets",
        usage: "Adds one-click palette chips below the input for rapid token selection.",
      },
    ],
    useCases: {
      whenToUse: ["Theme studios, .itermcolors slot editors, brand token customization, and design tools."],
      whenNotToUse: [
        "Picking from 3–5 fixed semantic tones (success/warning/danger) — use RadioGroup or Select.",
      ],
    },
    a11y: [
      "Both the native color swatch and hex text field expose explicit aria-labels and keyboard focus.",
      "Concentric radius (calc(var(--_inner) + var(--_pad))) keeps the inner swatch optically aligned with the outer border.",
    ],
    example: `import { ColorPicker } from "utsuri";

export function Example() {
  return <>
    <ColorPicker
      label="Accent Color"
      meta="Ansi 4"
      defaultValue="#458588"
      presets={["#458588", "#3a94c5", "#1e66f5", "#7aa2f7"]}
    />
  </>;
}`,
  },
  {
    slug: "form",
    name: "Form",
    category: "data-entry",
    optics: "none",
    summary:
      "Submit native form values with Base UI or manage typed validation and submission state with TanStack Form.",
    variants: [
      { name: "Form", usage: "Submit native values and connect field errors with Base UI." },
      { name: "useForm", usage: "Re-exports @tanstack/react-form useForm with Utsuri field contracts." },
      {
        name: "Fieldset (cascading lock)",
        usage:
          "Ant Design-style disabled context across React; local disabled={false} overrides remain active.",
      },
      {
        name: "sync + async validation",
        usage: "Field-level onChange / onBlur validation without custom form boilerplate.",
      },
    ],
    useCases: {
      whenToUse: [
        "Multi-field forms, settings panels, and workflows requiring typed validation and dirty/submitting state.",
      ],
      whenNotToUse: ["Single instant search inputs or toggles — bind directly to state."],
    },
    a11y: [
      'Errors render with role="alert" and pair with aria-invalid on inputs.',
      "Submit button honors global :disabled contract while validating or submitting.",
    ],
    example: `import { Form, Field, Input, Button } from "utsuri";

export function Example() {
  return <>
    <Form onSubmit={event => event.preventDefault()}>
      <Field label="Name" name="name"><Input required /></Field>
      <Button type="submit">Save</Button>
    </Form>
  </>;
}`,
  },
  {
    slug: "virtual-list",
    name: "Virtual List",
    category: "general",
    optics: "none",
    summary: "Render the visible rows of a long feed, a variable-height log, or a horizontal strip.",
    variants: [
      {
        name: "Measured rows with a jump ref",
        usage: "Jump to a log entry with scrollToIndex() and measure rows as text wraps.",
      },
      {
        name: "dynamicSize",
        usage: "Auto-measures variable-height multi-line items via measureElement.",
      },
      { name: 'orientation="horizontal"', usage: "Virtualized horizontal card strips." },
      {
        name: "Custom picker",
        usage:
          "The picker example combines search and VirtualList. Select, DropdownMenu, and CommandPalette render their own options. For large tables, set virtualized on DataTable.",
      },
    ],
    useCases: {
      whenToUse: ["Long lists where rendering every item slows down scrolling or updates."],
      whenNotToUse: [
        "Short lists (< 50 items) where native DOM flow is simpler and supports Ctrl+F page search.",
      ],
    },
    a11y: [
      "Pass a header to keep a search field or item count visible above a vertical list.",
      "Vertical lists allow the surrounding page or panel to scroll at either end, even with a fixed header.",
      "Supports imperative scrollToIndex() so keyboard navigation stays in sync with virtualized items.",
    ],
    example: `import { VirtualList } from "utsuri";

export function Example() {
  const tenThousandItems = Array.from({ length: 10000 }, (_, i) => ({ label: String(i + 1) }));
  return <>
    <VirtualList
      items={tenThousandItems}
      height={240}
      estimateSize={38}
      dynamicSize
      renderItem={(item) => <span>{item.label}</span>}
    />
  </>;
}`,
  },
  {
    slug: "dialog",
    name: "Dialog",
    category: "feedback",
    optics: "interactive",
    summary:
      "Dialog adapts to the available space, locks background scrolling in the viewport and returns focus on dismissal.",
    variants: [
      {
        name: "destructive confirmation",
        usage: "Defaults initialFocus to [data-cancel] with danger confirm button.",
      },
      { name: "standard modal", usage: "Focused task or form requiring user decision." },
    ],
    useCases: {
      whenToUse: ["Confirming irreversible deletions or capturing required blocking input."],
      whenNotToUse: ["Non-blocking updates belong beside the action or in a Callout."],
    },
    a11y: [
      'Viewport dialogs lock background scrolling. Use scope="container" inside a positioned panel to keep the backdrop local. Escape returns focus to the trigger.',
      "Use Expand and Collapse to resize a long sheet without dragging.",
    ],
    example: `import { Dialog } from "utsuri";

export function Example() {
  return <>
    <Dialog trigger="View preset" title="Preset details" description="Built-in presets are read-only." confirmLabel="Done" />
  </>;
}`,
  },
  {
    slug: "drawer",
    name: "Drawer",
    category: "feedback",
    optics: "interactive",
    summary: "Edge-anchored modal sheet sliding smoothly from the viewport edge for inspectors and settings.",
    variants: [
      { name: "right sheet (default)", usage: "Detail panels, token editors, and secondary workflows." },
    ],
    useCases: {
      whenToUse: ["Richer multi-field forms or detail inspectors that benefit from full viewport height."],
      whenNotToUse: ["Short binary yes/no confirmations — use AlertDialog."],
    },
    a11y: [
      'Use scope="container" inside a positioned panel to limit the backdrop and trap focus without locking the page. This is the default inside a configured shadow root.',
    ],
    example: `import { Drawer } from "utsuri";

export function Example() {
  return (
    <Drawer trigger="Inspect" title="Inspector">...</Drawer>
  );
}`,
  },
  {
    slug: "popover",
    name: "Popover",
    category: "feedback",
    optics: "interactive",
    summary: "Anchored floating surface for rich contextual information and lightweight secondary controls.",
    variants: [
      {
        name: "Popover",
        usage: "Click-triggered interactive panel with title, description, and close action.",
      },
      { name: "Tooltip", usage: "Hover/focus-triggered brief label (never put interactive buttons inside)." },
    ],
    useCases: {
      whenToUse: ["Supplemental explanations or lightweight secondary controls without leaving context."],
      whenNotToUse: ["Critical confirmations requiring attention — use Dialog."],
    },
    a11y: ["Escape closes immediately and restores focus; smooth 200ms/150ms anchored transition."],
    example: `import { Button, Popover, Tooltip } from "utsuri";

export function Example() {
  return <>
    <Popover trigger="Info" title="Details" description="..." />
    <Tooltip content="Shortcut ⌘K"><Button>Hint</Button></Tooltip>
  </>;
}`,
  },
  {
    slug: "toast",
    name: "Toast & Notifications",
    category: "feedback",
    optics: "none",
    summary:
      "Keep action feedback beside its control. Reserve transient notifications for unsolicited events from elsewhere.",
    variants: [
      {
        name: "CopyButton",
        usage: "Confirm a completed write at the button. Keep failure visible for retry.",
      },
      {
        name: "InlineFeedback",
        usage: "Keep a status region mounted beside an action or its surviving container.",
      },
      {
        name: "ToastViewport",
        usage: "Subscribe once per client to an authenticated stream of incoming notifications.",
      },
    ],
    useCases: {
      whenToUse: ["A teammate mentions you in another thread. Keep the message in the inbox as well."],
      whenNotToUse: [
        "Copies, saves, optimistic updates and delayed results of your own actions.",
        "Blocking issues or required decisions. Keep a banner visible or use an alert dialog.",
      ],
    },
    a11y: [
      "Keep focus on the action. Announce each result once and retain a way to revisit incoming events.",
      "Filter local echoes and action results before delivery. Use stable event IDs across reconnects.",
    ],
    example: `import { CopyButton, InlineFeedback, ToastViewport, type ToastViewportProps } from "utsuri";

export function Example({ clientId, subscribe, status }: ToastViewportProps & { status?: string }) {
  return <>
    <CopyButton value="var(--ut-link)" label="Copy token" />
    <InlineFeedback>{status}</InlineFeedback>
    <ToastViewport clientId={clientId} subscribe={subscribe} />
  </>;
}`,
  },
  {
    slug: "progress",
    name: "Progress, Callout & Skeleton",
    category: "feedback",
    optics: "none",
    summary:
      "Determinate progress bars, inline semantic callouts, and reduced-motion-safe loading skeletons.",
    variants: [
      { name: "Progress", usage: "Accessible progressbar with live numeric value." },
      { name: "Callout", usage: "Inline status notice (default, success, danger)." },
      { name: "Skeleton", usage: "Layout-preserving placeholder shimmer." },
    ],
    useCases: {
      whenToUse: [
        "Communicating ongoing build/upload progress or reserving layout geometry while data loads.",
      ],
      whenNotToUse: ["Instant local operations under 200ms (avoid flash of skeleton)."],
    },
    a11y: ["Skeleton animation automatically halts under prefers-reduced-motion: reduce."],
    example: `import { Progress, Skeleton } from "utsuri";

export function Example() {
  return <>
    <Progress label="Build" value={68} />
    <Skeleton style={{ height: 14, width: "60%" }} />
  </>;
}`,
  },
  ...controlDocs,
];

export function getComponentsByCategory(category: ComponentCategory): ComponentDoc[] {
  return COMPONENT_DOCS.filter((c) => c.category === category);
}

export function getOrderedComponents(): ComponentDoc[] {
  return CATEGORY_ORDER.flatMap((category) => getComponentsByCategory(category));
}
