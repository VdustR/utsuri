import { copyMessages } from "./copyFeedback";
import React, { useState } from "react";
import {
  useActionFeedback,
  Accordion,
  Button,
  Checkbox,
  CommandPalette,
  AlertDialog,
  Drawer,
  DropdownMenu,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  SegmentedControl,
  Combobox,
  Slider,
  Switch,
  Tabs,
  Tooltip,
} from "utsuri";

export function NavigationDemo() {
  const [cmdOpen, setCmdOpen] = useState(false);
  const tokens = useActionFeedback(copyMessages);
  const [log, setLog] = useState("Try Tabs, SegmentedControl, Menu, Pagination, or ⌘K");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <SegmentedControl
        defaultValue="app"
        onValueChange={(v) => {
          setLog(`Segmented: ${v}`);
        }}
        aria-label="Mode"
        options={[
          { value: "app", label: "Web App" },
          { value: "docs", label: "Docs" },
          { value: "stage", label: "Slides" },
        ]}
      />
      <Tabs
        defaultValue="overview"
        aria-label="Nav Tabs"
        items={[
          {
            value: "overview",
            label: "Overview",
            content: "Automatic concentric radii + WebGL2 morph capsule.",
          },
          {
            value: "keyboard",
            label: "Keyboard",
            content: "ArrowLeft / ArrowRight / Home / End navigation.",
          },
        ]}
      />
      <div className="site-row">
        <DropdownMenu
          trigger="Actions ▾"
          items={[
            {
              id: "copy",
              label: "Copy Tokens",
              shortcut: "⌘C",
              onSelect: () => void tokens.copy("var(--ut-link)"),
            },
            { id: "cmd", label: "Open Command Palette", shortcut: "⌘K", onSelect: () => setCmdOpen(true) },
            {
              id: "reset",
              label: "Reset",
              tone: "danger",
              separatorBefore: true,
              onSelect: () => setLog("Reset"),
            },
          ]}
        />
        <Button onClick={() => setCmdOpen(true)}>Command Palette ⌘K</Button>
      </div>
      {tokens.feedback}
      <Pagination
        defaultPage={2}
        totalPages={5}
        onPageChange={(p) => {
          setLog(`Page ${p} of 5`);
        }}
      />
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        bindShortcut
        actions={[
          { value: "go-tokens", label: "Go to Tokens", onSelect: () => (window.location.href = "/tokens") },
          {
            value: "go-resilience",
            label: "Go to Resilience & A11y",
            onSelect: () => (window.location.href = "/resilience"),
          },
          {
            value: "log",
            label: "Run Sample Action",
            shortcut: "↵",
            onSelect: () => setLog("Ran command via ⌘K"),
          },
        ]}
      />
      <output className="ut-mono ut-muted">{log}</output>
    </div>
  );
}

export function DataEntryDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Combobox
        label="Theme Preset (with CJK IME search)"
        defaultValue="gruvbox-dark"
        options={[
          { value: "gruvbox-dark", label: "Gruvbox Dark · 暖灰暗色" },
          { value: "catppuccin-latte", label: "Catppuccin Latte · 柔和淺色" },
          { value: "kanagawa-wave", label: "Kanagawa Wave · 浮世繪藍" },
        ]}
      />
      <Slider label="Optical Intensity" defaultValue={64} />
      <div className="site-row">
        <Checkbox defaultChecked label="Follow OS theme" />
        <Switch defaultChecked aria-label="Enable optics" />
      </div>
      <RadioGroup
        defaultValue="standard"
        aria-label="Density"
        options={[
          { value: "compact", label: "Compact" },
          { value: "standard", label: "Standard" },
          { value: "relaxed", label: "Relaxed" },
        ]}
      />
    </div>
  );
}

export function FeedbackDemo() {
  const preset = useActionFeedback();
  const [progress, setProgress] = useState(68);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="site-row">
        <AlertDialog
          trigger="Delete Preset"
          triggerVariant="danger"
          title="Delete custom preset?"
          description="This removes the custom preset and its settings."
          confirmVariant="danger"
          onConfirm={() => preset.report("Preset deleted.")}
        />
        <Drawer
          trigger="Open Drawer"
          title="Inspector Drawer"
          description="Edge sheet with scroll lock, Escape dismiss, and focus restoration."
        >
          <p className="ut-muted">Great for settings panels, detail inspectors, and mobile navigation.</p>
        </Drawer>
        <Button variant="primary" onClick={() => preset.report("Preferences saved.")}>
          Save preferences
        </Button>
      </div>
      {preset.feedback}

      <Progress label="Build Progress" value={progress} />
      <div className="site-row">
        <Button onClick={() => setProgress((p) => Math.max(0, p - 20))}>-20%</Button>
        <Button onClick={() => setProgress((p) => Math.min(100, p + 20))}>+20%</Button>
      </div>
    </div>
  );
}

export function DisplayOverlaysDemo() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="site-row">
        <Popover
          trigger="Open Popover"
          title="Anchored Popover"
          description="Smooth enter/exit with collision handling."
        />
        <Tooltip content="Keyboard & hover accessible tooltip">
          <Button>Hover or Focus Tooltip</Button>
        </Tooltip>
      </div>
      <Accordion
        defaultValue={["one"]}
        items={[
          {
            value: "one",
            title: "Zero-boilerplate styling",
            content: "Import utsuri without manually adding ut-* classes.",
          },
          {
            value: "two",
            title: "Shadow DOM compatible",
            content: "Use adoptStyles(shadowRoot) to share one Constructable Stylesheet.",
          },
        ]}
      />
    </div>
  );
}
