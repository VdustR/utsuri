import type { ComponentDoc } from "./components";

function page(
  name: string,
  category: ComponentDoc["category"],
  optics: ComponentDoc["optics"],
  summary: string,
  alternative: string,
  keyboard: string,
  variant: [string, string],
  example: string,
  imports = name,
): ComponentDoc {
  const slug = name
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace("OTPField", "OTP-Field")
    .toLowerCase();
  const displayName = name.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^OTPField$/, "OTP Field");
  const source = example.startsWith("export ")
    ? example
    : `export function Example() {\n  return (\n    ${example.replaceAll("\n", "\n    ")}\n  );\n}`;
  return {
    slug,
    name: displayName,
    category,
    optics,
    summary,
    variants: [{ name: variant[0], usage: variant[1] }],
    useCases: { whenToUse: [summary], whenNotToUse: [alternative] },
    a11y: [keyboard],
    example: `import { ${imports} } from "utsuri";\n${example.includes("useState(") ? 'import { useState } from "react";\n' : ""}\n${source}`,
  };
}

export const controlDocs = [
  page(
    "UploadQueue",
    "feedback",
    "interactive",
    "Track concurrent file transfers with cancellation and retry.",
    "Use FileDropZone to collect files without starting transfers.",
    "Browse files opens the picker. Each file has named actions. In this demo, transfers are simulated locally.",
    [
      "Transport",
      "Pass upload a function that honors signal, reports percentages via onProgress and rejects on failure. Set autoStart to false for manual submission. Use ref.enqueue(files) to append a batch programmatically. Disabling pauses queued work while active uploads finish.",
    ],
    `<UploadQueue label="Attachments" concurrency={2}
  upload={async (file, { signal }) => {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/uploads", { method: "POST", body, signal });
    if (!response.ok) throw new Error("Upload failed");
  }} />`,
  ),
  page(
    "Calendar",
    "data-entry",
    "interactive",
    "Pick one day, several dates or a continuous interval in a localized month grid.",
    "Use DateRangeField for direct keyboard entry with native device pickers.",
    "Arrows move by day or week. Page Up and Page Down switch months. Press Enter twice to choose a range.",
    [
      "Calendar dates",
      "Use YYYY-MM-DD strings. Set locale and firstDayOfWeek for regional conventions. Key events by ISO date to show an agenda for the focused day. Supply min, max and isDateUnavailable to limit selection. A range submits .start and .end. Multiple dates repeat the field name.",
    ],
    '<Calendar label="Stay" mode="range" name="stay" locale="en-US"\n  defaultValue={{ start: "2028-02-14", end: "2028-02-18" }}\n  events={{ "2028-02-14": ["09:30 · Design review"] }}\n  isDateUnavailable={day => day === "2028-02-22"} />',
  ),
  page(
    "TreeView",
    "navigation",
    "interactive",
    "Explore a hierarchy with independent expansion and selection.",
    "Use NavigationMenu for flat destinations.",
    "Right expands or descends. Left collapses or moves to the parent. Up, Down, Home and End move focus. Space selects. Type to find an item.",
    [
      "Selection",
      "Use unique IDs across the tree. Supply selectedKeys and expandedKeys to control each state. Disabled branches block their descendants.",
    ],
    '<TreeView label="Workspace" defaultExpandedKeys={["docs"]} items={[\n  { id: "docs", label: "Documents", children: [{ id: "notes", label: "Notes" }] },\n  { id: "archive", label: "Archive" },\n]} />',
  ),
  page(
    "FileDropZone",
    "data-entry",
    "interactive",
    "Choose local files by browsing or dropping them into a form.",
    "Use a separate progress indicator for uploads.",
    "Browse files opens the device picker. File names and errors are announced.",
    [
      "Local selection",
      "Each selection replaces the previous one. A rejected batch clears the selection. maxBytes applies per file. Validate files again on the server.",
    ],
    '<FileDropZone label="Drop attachments here (1 MiB each)" name="files" multiple maxBytes={1048576} />',
  ),
  page(
    "TagInput",
    "data-entry",
    "interactive",
    "Collect short lists of free-form tags.",
    "Use CheckboxGroup for a fixed vocabulary.",
    "Enter adds a tag after composition ends. Tab to a remove button and press Space to delete. Paste lines or tab-separated cells into an empty input to add multiple tags. Undo restores the previous list after a paste or removal.",
    [
      "Repeated values",
      "Read tags with FormData.getAll. Leading and trailing spaces are trimmed and canonically equivalent labels count once.",
    ],
    '<TagInput label="Topics" name="topics" defaultValue={["Design", "Research"]} />',
  ),
  page(
    "DateRangeField",
    "data-entry",
    "interactive",
    "Collect a calendar interval for a report or reservation.",
    "Use a timestamp input for time zones or exact times.",
    "Native date controls follow device conventions. A reversed range blocks form submission.",
    [
      "Calendar dates",
      "Use YYYY-MM-DD strings. FormData contains period.start and period.end when name is period.",
    ],
    '<DateRangeField label="Report period" name="period" required min="2026-01-01" max="2026-12-31" />',
  ),
  page(
    "EmptyState",
    "feedback",
    "ambient",
    "Explain why a collection is empty and give one useful next step.",
    "Use Skeleton for the first load. Keep valid results visible while refreshing.",
    "Keep the action keyboard accessible and announce the updated result count.",
    ["Filtered list", "DataTable offers Clear filter when a search returns no rows."],
    '<EmptyState title="No saved views" description="Save a filter to reuse it here." />',
  ),
  page(
    "AlertDialog",
    "feedback",
    "ambient",
    "Ask for a decision before discarding unsaved work.",
    "Use Dialog for ordinary editing.",
    "Cancel receives focus first. Escape closes the alert and returns to the trigger.",
    [
      "Confirmation",
      "Use confirmVariant to distinguish destructive actions and provide an explicit action verb.",
    ],
    `export function Confirm() {
  const [discarded, setDiscarded] = useState(false);
  return <>
    <AlertDialog trigger="Discard" title="Discard the draft?"
    description="Your edits will be lost." confirmLabel="Discard"
    confirmVariant="danger" onConfirm={() => setDiscarded(true)} />
    <output>{discarded ? "Draft discarded" : "Draft ready"}</output>
  </>;
}`,
  ),
  page(
    "Autocomplete",
    "data-entry",
    "interactive",
    "Suggest matching names while accepting free text.",
    "Use Combobox to require an existing option.",
    "Move through suggestions with the arrow keys. Escape keeps the typed text.",
    ["Free text", "Use items for suggestions and onValueChange to capture typed text."],
    '<Autocomplete label="City" items={["Kyoto", "Kobe", "Osaka"]} />',
  ),
  page(
    "Avatar",
    "data-display",
    "none",
    "Identify a person or team with an image and fallback initials.",
    "Use Icon for actions.",
    "Give a meaningful image an alt label. Skip repeated names when adjacent text identifies the person.",
    ["Image fallback", "Provide initials as children while the image loads or if it fails."],
    '<Avatar src="/team.png" alt="Studio team" shape="circle">ST</Avatar>',
  ),
  page(
    "CheckboxGroup",
    "data-entry",
    "interactive",
    "Collect independent preferences under one label.",
    "Use RadioGroup for one required choice.",
    "Tab visits each choice. Space changes only the focused checkbox.",
    ["Multiple choices", "Use the same name to submit each checked value in FormData."],
    '<CheckboxGroup label="Delivery" name="channels" defaultValue={["mail"]}\n  options={[{ value: "mail", label: "Email" }, { value: "push", label: "Push" }]} />',
  ),
  page(
    "Collapsible",
    "general",
    "interactive",
    "Reveal optional details beneath a single trigger.",
    "Use Accordion to coordinate several sections.",
    "Enter and Space toggle the panel. Focus stays on the trigger.",
    [
      "Disclosure",
      "Set defaultOpen for initially visible details or control open from the parent. Use keepMounted to retain local edits while closed.",
    ],
    '<Collapsible trigger="Details">Saved locally.</Collapsible>',
  ),
  page(
    "Combobox",
    "data-entry",
    "interactive",
    "Search a list and commit one of its values.",
    "Use Autocomplete for custom values.",
    "Type to filter. Enter commits the highlighted result and Escape cancels.",
    ["Searchable choice", "Store the selected value separately from the search query."],
    `export function CityPicker() {
  return <Combobox label="City" defaultValue="kyoto"
    options={[{ value: "kyoto", label: "Kyoto" }, { value: "kobe", label: "Kobe" }]} />;
}`,
  ),
  page(
    "ContextMenu",
    "navigation",
    "ambient",
    "Offer actions for a specific item on right-click or long press.",
    "Expose essential actions in a visible menu too.",
    "Shift+F10 opens the menu on the focused target. Use arrows to navigate and Escape to dismiss.",
    [
      "Context actions",
      "ContextMenu can lock page scrolling while open, even inside a shadow root. For a visible alternative, pass the same items to DropdownMenu inside Localization with a shadow root.",
    ],
    `export function Example() {
  const [status, setStatus] = useState("");
  return <>
    <ContextMenu label="Draft actions" items={[{ id: "edit", label: "Edit", onSelect: () => setStatus("Editing draft") }]}>Draft</ContextMenu>
    <output>{status}</output>
  </>;
}`,
  ),
  page(
    "Field",
    "data-entry",
    "none",
    "Associate an input with its label, help text and validation feedback.",
    "Use Fieldset to group multiple fields.",
    "Activate the label to focus the input. Keep errors specific to the field.",
    ["Required", "Set required on the input and supply a clear error on Field."],
    '<Field label="Name" name="name" error="Enter a name."><Input required /></Field>',
    "Field, Input",
  ),
  page(
    "Fieldset",
    "data-entry",
    "none",
    "Group related controls and give the group a legend.",
    "Use Field to label a single input.",
    "A disabled group skips inherited controls. An explicit disabled={false} opts a control back in.",
    ["Group", "The legend identifies the group. Each input still needs a label."],
    '<Fieldset legend="Address"><Field label="City"><Input /></Field></Fieldset>',
    "Fieldset, Field, Input",
  ),
  page(
    "Menubar",
    "navigation",
    "interactive",
    "Group desktop commands under a horizontal row of menus.",
    "Use NavigationMenu for destination links.",
    "Left and Right move between menus. Down opens the command list.",
    ["Commands", "Use one menu per command family and disable unavailable actions."],
    `export function Example() {
  const [status, setStatus] = useState("");
  return <>
    <Menubar label="Editor" menus={[{ label: "File", items: [
      { id: "new", label: "New", onSelect: () => setStatus("New document") },
    ] }]} />
    <output>{status}</output>
  </>;
}`,
  ),
  page(
    "Meter",
    "data-display",
    "none",
    "Show a measurement within a known range, such as disk usage.",
    "Use Progress to report work in progress.",
    "Supply a visible label and a meaningful range. Measurements do not take focus.",
    ["Bounded value", "Set min and max to the units of the measurement."],
    '<Meter label="Storage used" value={72} max={100} />',
  ),
  page(
    "NavigationMenu",
    "navigation",
    "interactive",
    "Organize related destinations into expandable link lists.",
    "Use Menubar for application commands.",
    "Tab to a trigger and press Enter to expose its links. Escape closes the list.",
    ["Link group", "Mark the current link so it remains identifiable when the menu opens."],
    '<NavigationMenu label="Docs" items={[{ label: "Foundations",\n  links: [{ label: "Colors", href: "/tokens" }] }]} />',
  ),
  page(
    "NumberField",
    "data-entry",
    "interactive",
    "Edit a numeric quantity with a keyboard or step buttons.",
    "Use Input for identifiers with leading zeroes.",
    "Arrow keys step the value within the configured range. Localization sets the role description and step button names.",
    ["Bounded stepper", "Set min, max and step to restrict manual changes."],
    '<NumberField label="Columns" min={1} max={12} defaultValue={4} />',
  ),
  page(
    "FlowView",
    "navigation",
    "none",
    "Move through the steps of one task, such as signing in or setting up an account.",
    "Use Tabs when people can open the sections in any order.",
    "A new step moves focus to its title. Going back returns focus to the control that opened the step.",
    [
      "Steps",
      "Give each step a stable viewKey. depth sets the direction of travel. Mark a preferred control with data-flow-focus. Mark the control that opens a step with data-flow-return and that step's key. Keep drafts above FlowView because a step unmounts after it leaves.",
    ],
    `export function Example() {
  const [step, setStep] = useState("name");
  return step === "name" ? (
    <FlowView viewKey="name" title="Name your studio">
      <Button data-flow-return="palette" onClick={() => setStep("palette")}>Continue</Button>
    </FlowView>
  ) : (
    <FlowView viewKey="palette" depth={1} title="Choose a palette" onBack={() => setStep("name")}>
      <Button onClick={() => setStep("name")}>Use Gruvbox</Button>
    </FlowView>
  );
}`,
    "Button, FlowView",
  ),
  page(
    "OTPField",
    "data-entry",
    "interactive",
    "Enter a short verification code across individually labeled cells.",
    "Use Input for a regular password.",
    "For multi-cell codes, each accessible name includes the cell position. Paste the entire code into the first cell or use Backspace to move between cells.",
    [
      "One-time code",
      "Set length to the expected code size. Pass error to mark a rejected code and announce the reason. Include the prop from the start to reserve its line. Do not log entered codes.",
    ],
    '<OTPField label="Verification code" name="code" length={6} />',
  ),
  page(
    "PreviewCard",
    "feedback",
    "ambient",
    "Show a brief preview of a link destination.",
    "Use Popover for interactive actions.",
    "Keep the trigger a working link. Include essential information outside the preview.",
    ["Link preview", "Use a short description that leaves the destination accessible by link."],
    '<PreviewCard href="/tokens" trigger="Colors">Browse the palette.</PreviewCard>',
  ),
  page(
    "ScrollArea",
    "general",
    "none",
    "Keep a long region within a fixed height with scrollbars at its edges.",
    'Let short page content flow naturally. Use boundary="contain" only for an independent pane.',
    "Label the region and keep it focusable so keyboard users can scroll.",
    [
      "Vertical and horizontal",
      "Set height to bound the viewport. Each axis gains a thumb only when needed.",
    ],
    '<ScrollArea label="History" height={160}>\n  {Array.from({ length: 20 }, (_, i) => <p key={i}>Revision {i + 1}</p>)}\n</ScrollArea>',
  ),
  page(
    "Toggle",
    "data-entry",
    "interactive",
    "Keep a single tool pressed until it is activated again.",
    "Use Switch for a setting with on and off states.",
    "Space toggles aria-pressed. Keep the label stable.",
    ["Pressed", "Use defaultPressed for initial state or pressed with onPressedChange to control it."],
    "<Toggle defaultPressed>Bold</Toggle>",
  ),
  page(
    "ToggleGroup",
    "data-entry",
    "interactive",
    "Choose one or more related tool modes.",
    "Use Tabs when the choice changes a content panel.",
    "Arrow keys move within the group. Space toggles the focused tool.",
    ["Multiple", "Enable multiple when tools can stay active together."],
    '<ToggleGroup label="Style" multiple options={[\n  { value: "bold", label: "Bold" }, { value: "italic", label: "Italic" },\n]} />',
  ),
  page(
    "Toolbar",
    "navigation",
    "interactive",
    "Keep frequently used actions in a single keyboard group.",
    "Use a plain Button for a standalone action.",
    "Tab enters the toolbar. Arrow keys move between enabled tools.",
    ["Action row", "Group ToolbarButton actions under a descriptive toolbar label."],
    `export function Example() {
  const [status, setStatus] = useState("");
  return <>
    <Toolbar label="Edit">
      <ToolbarButton onClick={() => setStatus("Edit undone")}>Undo</ToolbarButton>
      <ToolbarButton disabled>Redo</ToolbarButton>
    </Toolbar>
    <output>{status}</output>
  </>;
}`,
    "Toolbar, ToolbarButton",
  ),
  page(
    "Tooltip",
    "feedback",
    "ambient",
    "Add a short hint to a labeled control.",
    "Use visible text for essential instructions.",
    "Hover or focus reveals the hint. Escape dismisses it.",
    ["Hint", "Use a brief pointer or keyboard hint on a control that already has a name."],
    '<Tooltip content="Control + K"><Button>Shortcut</Button></Tooltip>',
    "Button, Tooltip",
  ),
];
