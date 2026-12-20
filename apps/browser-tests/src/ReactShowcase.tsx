import React, { useState } from "react";
import {
  type ToastViewportProps,
  useActionFeedback,
  CopyButton,
  Accordion,
  Button,
  Checkbox,
  CommandPalette,
  Dialog,
  Fieldset,
  DropdownMenu,
  Popover,
  RadioGroup,
  SegmentedControl,
  Combobox,
  Switch,
  Tabs,
  ToastViewport,
  Timeline,
  TimelineItem,
  Tooltip,
} from "utsuri";

const OPTIONS = [
  { value: "gruvbox-dark", label: "Gruvbox Dark · 暖灰暗色" },
  { value: "catppuccin-latte", label: "Catppuccin Latte · 柔和淺色" },
  { value: "kanagawa-wave", label: "Kanagawa Wave · 浮世繪藍" },
];

const SURFACES = [
  { value: "operate", label: "Operate" },
  { value: "editorial", label: "Editorial" },
  { value: "stage", label: "Stage" },
] as const;

const DENSITIES = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
];

const subscribe: ToastViewportProps["subscribe"] = (receive) => {
  const listener = (event: Event) => receive((event as CustomEvent).detail);
  window.addEventListener("fixture:incoming", listener);
  return () => window.removeEventListener("fixture:incoming", listener);
};

function TimelineProbe() {
  const [reverse, setReverse] = useState(false);
  return (
    <>
      <Timeline>
        {(reverse ? ["B", "A"] : ["A", "B"]).map((item) => (
          <TimelineItem key={item}>{item}</TimelineItem>
        ))}
      </Timeline>
      <Button onClick={() => setReverse((v) => !v)}>Reverse timeline</Button>
    </>
  );
}

export function ReactShowcase({ standalone }: { standalone: boolean }) {
  const action = useActionFeedback();
  const copyTokens = () => void action.copy("var(--ut-link)", "Copied CSS tokens");
  const [locked, setLocked] = useState(false);
  const [preset, setPreset] = useState("gruvbox-dark");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [status, setStatus] = useState("Ready");

  return (
    <div className="fixture-stack" data-target="react">
      <div className="fixture-section-head" style={{ marginBottom: 0 }}>
        <h3 className="ut-display">React 19</h3>
        <span className="ut-mono ut-muted">utsuri</span>
      </div>

      <Combobox
        name="react-theme"
        label="Preset"
        triggerLabel="React Preset"
        searchLabel="React Search Preset"
        value={preset}
        onValueChange={(v) => {
          setPreset(v);
          setStatus(`Selected: ${v}`);
        }}
        options={OPTIONS}
      />

      <div className="fixture-row">
        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          trigger="Delete Preset"
          agentHidden
          agentConfirm="Delete the active preset"
          triggerVariant="danger"
          title="Delete custom preset?"
          description="Focus defaults to Cancel to prevent accidental destructive actions."
          cancelLabel="Cancel"
          confirmLabel="Confirm Delete"
          confirmVariant="danger"
          onConfirm={() => setStatus("Deleted preset")}
        />
        <DropdownMenu
          trigger="Actions ▾"
          items={[
            {
              id: "copy",
              label: "Copy CSS Tokens",
              shortcut: "⌘C",
              onSelect: copyTokens,
            },
            {
              id: "cmd",
              label: "Command Palette",
              shortcut: "⌘K",
              onSelect: () => setCmdOpen(true),
            },
            {
              id: "reset",
              label: "Reset Preset",
              tone: "danger",
              separatorBefore: true,
              onSelect: () => setStatus("Reset preset"),
            },
          ]}
        />
        <Button onClick={() => setCmdOpen(true)}>⌘K</Button>
        <CopyButton label="Copy preset" value={preset} />
        {action.feedback}
      </div>

      <div className="fixture-row">
        <Popover
          trigger="Info"
          title="Utsuri Popover"
          description="Anchored overlay with asymmetric enter/exit transition."
        />
        <Tooltip content="Zero-boilerplate tooltip">Hint</Tooltip>
        <Checkbox defaultChecked label="Sync OS" />
        <Switch defaultChecked aria-label="React Switch" />
      </div>

      <Switch aria-label="Fieldset Lock" checked={locked} onCheckedChange={setLocked} />
      <Fieldset disabled={locked}>
        <Button>Inherited action</Button>
        <Button disabled={false} onClick={() => setLocked(false)}>
          Unlock override
        </Button>
      </Fieldset>

      <RadioGroup
        name="react-density"
        defaultValue="compact"
        onValueChange={(v) => {
          setStatus(`Density: ${v}`);
        }}
        options={DENSITIES}
        aria-label="React Density"
      />

      <SegmentedControl defaultValue="operate" options={SURFACES} aria-label="React Surface" />

      <Tabs
        defaultValue="tokens"
        aria-label="React Tabs"
        items={[
          { value: "tokens", label: "Tokens", content: "OKLCH 12-step neutral ramp + WCAG >= 4.5:1." },
          { value: "optics", label: "Optics", content: "Single WebGL2 engine with 0-FPS idle sleep." },
        ]}
      />

      <Accordion
        defaultValue={["arch"]}
        items={[
          {
            value: "arch",
            title: "Utsuri",
            content: "Tokens, pure CSS @layer, Studio Specular WebGL2, and Base UI.",
          },
        ]}
      />

      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        bindShortcut
        actions={[
          { value: "copy-tokens", label: "Copy CSS Tokens", shortcut: "⌘C", onSelect: copyTokens },
          { value: "delete", label: "Open Delete Dialog", onSelect: () => setDialogOpen(true) },
        ]}
      />

      {standalone && <TimelineProbe />}
      <ToastViewport clientId="fixture-client" subscribe={subscribe} />

      <output className="fixture-output">{status}</output>
    </div>
  );
}
