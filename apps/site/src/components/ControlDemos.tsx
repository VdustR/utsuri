import { sitePath } from "../lib/sitePath";
import { useState } from "react";
import {
  Swap,
  EmptyState,
  DateRangeField,
  TagInput,
  FileDropZone,
  FlowView,
  AlertDialog,
  Autocomplete,
  Avatar,
  Button,
  CheckboxGroup,
  Collapsible,
  Combobox,
  ContextMenu,
  Field,
  Fieldset,
  Form,
  Icon,
  Input,
  Menubar,
  Meter,
  NavigationMenu,
  NumberField,
  OTPField,
  PreviewCard,
  ScrollArea,
  Stepper,
  Toggle,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
  Tooltip,
} from "utsuri";

const names = ["Everforest", "Gruvbox", "Kanagawa", "Rosé Pine", "Solarized", "Tokyo Night"];
const presets = names.map((label) => ({ label, value: label }));
const formats = ["Bold", "Italic", "Underline"].map((label) => ({ label, value: label }));
const channels = ["Email", "Push", "Digest"].map((label) => ({ label, value: label }));

const flowSteps = [
  { id: "name", label: "Studio", description: "Choose a name" },
  { id: "palette", label: "Palette", description: "Pick a theme preset" },
] as const;

function FlowDemo() {
  const [step, setStep] = useState("name");
  const [studio, setStudio] = useState("Quiet Frame");
  const [palette, setPalette] = useState("Gruvbox");
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, minBlockSize: 250, maxWidth: 440 }}>
      <Stepper steps={flowSteps} activeId={step} aria-label="Studio setup progress" />
      {step === "name" ? (
        <FlowView viewKey="name" title="Name your studio" description={`Current palette: ${palette}`}>
          <Field label="Studio name" name="studio">
            <Input value={studio} onChange={(event) => setStudio(event.target.value)} />
          </Field>
          <Button data-flow-return="palette" onClick={() => setStep("palette")}>
            Continue
          </Button>
        </FlowView>
      ) : (
        <FlowView
          viewKey="palette"
          depth={1}
          title="Choose a palette"
          description="Your choice applies to this example only."
          onBack={() => setStep("name")}
        >
          <div className="ut-control-row">
            {["Gruvbox", "Kanagawa"].map((name) => (
              <Button
                key={name}
                onClick={() => {
                  setPalette(name);
                  setStep("name");
                }}
              >
                {name}
              </Button>
            ))}
          </div>
        </FlowView>
      )}
    </div>
  );
}

export function FormDemo() {
  const [result, setResult] = useState("");
  return (
    <Form
      className="ut-field"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(String(new FormData(event.currentTarget).get("name")));
      }}
    >
      <Field
        label="Preset name"
        name="name"
        description="Use at least three characters."
        reserveErrorSpace
        error="Enter a longer preset name."
      >
        <Input required minLength={3} placeholder="Evening sky" />
      </Field>
      <div className="site-row">
        <Button type="submit">Save preset</Button>
        <output>
          <Swap reserve={["Saved Twilight"]}>{result && `Saved ${result}`}</Swap>
        </output>
      </div>
    </Form>
  );
}

function Actions({ context }: { context?: boolean }) {
  const [status, setStatus] = useState("Draft");
  const items = [
    { id: "publish", label: "Mark ready", onSelect: () => setStatus("Ready") },
    { id: "lock", label: "Lock", disabled: true, onSelect: () => setStatus("Locked") },
    { id: "reset", label: "Reset", tone: "danger" as const, onSelect: () => setStatus("Draft") },
  ];
  return (
    <div className="ut-field">
      {context ? (
        <ContextMenu label="Draft actions" items={items}>
          Right-click, long-press or use Shift+F10
        </ContextMenu>
      ) : (
        <Menubar
          label="Document"
          menus={[
            { label: "File", items },
            {
              label: "Review",
              items: [{ id: "review", label: "Request review", onSelect: () => setStatus("In review") }],
            },
          ]}
        />
      )}
      <output>{status}</output>
    </div>
  );
}

function AlertExample() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState("Draft available");
  return (
    <div className="site-row">
      <AlertDialog
        trigger="Discard draft"
        open={open}
        onOpenChange={setOpen}
        title="Discard this draft?"
        description="Your unsaved edits will be lost."
        confirmVariant="danger"
        confirmLabel="Discard"
        onConfirm={() => setState("Draft discarded")}
      />
      <output>{state}</output>
    </div>
  );
}

function PresetChoice() {
  const [value, setValue] = useState("Kanagawa");
  return <Combobox label="Palette" options={presets} value={value} onValueChange={setValue} />;
}

function EditorTools() {
  const [size, setSize] = useState(16);
  return (
    <div className="ut-field">
      <Toolbar label="Text size">
        <ToolbarButton disabled={size <= 12} onClick={() => setSize(size - 2)}>
          Smaller
        </ToolbarButton>
        <ToolbarButton onClick={() => setSize(16)}>Reset</ToolbarButton>
        <ToolbarButton disabled={size >= 24} onClick={() => setSize(size + 2)}>
          Larger
        </ToolbarButton>
      </Toolbar>
      <output style={{ fontSize: size }}>Sample text · {size}px</output>
    </div>
  );
}

function Capacity() {
  const [value, setValue] = useState(62);
  return (
    <div className="ut-field">
      <Meter label="Disk usage" value={value} />
      <NumberField
        label="Used space (GB)"
        value={value}
        min={0}
        max={100}
        onValueChange={(n) => setValue(n ?? 0)}
      />
    </div>
  );
}

function Format() {
  const [active, setActive] = useState<string[]>(["Bold"]);
  return (
    <div className="ut-field">
      <ToggleGroup label="Text style" multiple options={formats} value={active} onValueChange={setActive} />
      <p
        style={{
          fontWeight: active.includes("Bold") ? 700 : 400,
          fontStyle: active.includes("Italic") ? "italic" : "normal",
          textDecoration: active.includes("Underline") ? "underline" : "none",
        }}
      >
        The quiet optical frame
      </p>
    </div>
  );
}

export const controlDemos = {
  "file-drop-zone": () => (
    <form>
      <FileDropZone
        label="Drop themes, text, or images here (1 MiB each)"
        name="files"
        multiple
        accept=".itermcolors,.xml,.plist,.txt,image/*"
        maxBytes={1048576}
      />
    </form>
  ),
  "tag-input": () => (
    <form>
      <TagInput label="Topics" name="topics" defaultValue={["Design", "Research"]} />
    </form>
  ),
  "date-range-field": () => (
    <form>
      <DateRangeField
        label="Report period"
        name="period"
        required
        min="2026-01-01"
        max="2026-12-31"
        defaultValue={{ start: "2026-05-01", end: "2026-05-31" }}
      />
      <Button type="reset" variant="ghost">
        Reset dates
      </Button>
    </form>
  ),
  "empty-state": function Results() {
    const [filtered, setFiltered] = useState(true);
    return (
      <div className="ut-field">
        <output>{filtered ? "0 results" : "2 results"}</output>
        {filtered ? (
          <EmptyState
            title="No matching views"
            description="Try showing all saved views."
            action={<Button onClick={() => setFiltered(false)}>Clear filter</Button>}
          />
        ) : (
          <>
            <ul>
              <li>Active projects</li>
              <li>Recent activity</li>
            </ul>
            <Button onClick={() => setFiltered(true)}>Apply filter</Button>
          </>
        )}
      </div>
    );
  },
  "alert-dialog": AlertExample,
  autocomplete: () => (
    <Autocomplete label="Palette name" placeholder="Type a name or choose a suggestion" items={names} />
  ),
  avatar: () => (
    <div className="site-row" style={{ gap: 14 }}>
      <Avatar size="lg" shape="circle" src={sitePath("/utsuri.svg")} alt="Utsuri" status="online">
        UT
      </Avatar>
      <Avatar shape="circle" tone="accent" status="away" role="img" aria-label="Aki Kato">
        AK
      </Avatar>
      <Avatar shape="square" size="sm" tone="success" status="busy">
        YM
      </Avatar>
      <Avatar shape="circle" status="offline">
        NO
      </Avatar>
    </div>
  ),
  "checkbox-group": () => (
    <CheckboxGroup label="Notifications" name="channels" defaultValue={["Email"]} options={channels} />
  ),
  collapsible: () => (
    <Collapsible trigger="Palette details">
      Sixteen base colors provide the source for text, surfaces and highlights.
    </Collapsible>
  ),
  combobox: PresetChoice,
  "context-menu": () => <Actions context />,
  field: FormDemo,
  fieldset: () => (
    <Fieldset legend="Delivery address">
      <Field label="City">
        <Input defaultValue="Kyoto" />
      </Field>
      <Field label="Postal code">
        <Input placeholder="600-0000" />
      </Field>
    </Fieldset>
  ),
  menubar: () => <Actions />,
  meter: Capacity,
  "navigation-menu": () => (
    <NavigationMenu
      label="Documentation"
      items={[
        {
          label: "Foundations",
          links: [
            { label: "Colors", href: sitePath("/tokens") },
            { label: "Typography", href: sitePath("/foundations") },
            { label: "Private library (invite only)", href: sitePath("/private"), disabled: true },
          ],
        },
        {
          label: "Library",
          links: [
            { label: "Components", href: sitePath("/components") },
            { label: "Templates", href: sitePath("/templates") },
          ],
        },
      ]}
    />
  ),
  "number-field": () => <NumberField label="Columns" min={1} max={12} defaultValue={4} />,
  "flow-view": () => <FlowDemo />,
  "otp-field": () => <OTPField label="Sample verification code" name="sample" />,
  "preview-card": () => (
    <PreviewCard trigger="Color and tokens" href={sitePath("/tokens")}>
      <strong>Color and tokens</strong>
      <p>Explore the palettes and compare their contrast.</p>
    </PreviewCard>
  ),
  "scroll-area": () => (
    <ScrollArea label="Palette library" height={152}>
      <ol style={{ paddingInlineStart: 22 }}>
        {names.map((name) => (
          <li key={name} style={{ paddingBlock: 8 }}>
            {name}
          </li>
        ))}
      </ol>
    </ScrollArea>
  ),
  toggle: () => <Toggle>Pin to sidebar</Toggle>,
  "toggle-group": Format,
  toolbar: EditorTools,
  tooltip: () => (
    <Tooltip content="Open the command palette with Ctrl + K">
      <Button>
        <Icon name="command" size="sm" /> Keyboard shortcut
      </Button>
    </Tooltip>
  ),
};
