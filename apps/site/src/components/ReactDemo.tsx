import React, { useState } from "react";
import { AlertDialog, SegmentedControl, Select } from "utsuri";

const OPTIONS = [
  { value: "gruvbox-dark", label: "Gruvbox Dark · 暖灰暗色" },
  { value: "catppuccin-latte", label: "Catppuccin Latte · 柔和淺色" },
  { value: "kanagawa-wave", label: "Kanagawa Wave · 浮世繪藍" },
];

export function ReactDemo() {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div className="site-row" style={{ justifyContent: "space-between" }}>
        <strong className="ut-display">React 19 Island</strong>
        <span className="ut-mono ut-muted">utsuri</span>
      </div>
      <Select label="Preset" defaultValue="gruvbox-dark" options={OPTIONS} />
      <SegmentedControl
        defaultValue="app"
        aria-label="React Mode"
        options={[
          { value: "app", label: "App" },
          { value: "docs", label: "Docs" },
          { value: "stage", label: "Stage" },
        ]}
      />
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        trigger="Delete Preset"
        triggerVariant="danger"
        title="Confirm delete?"
        description="This removes the custom preset and its settings."
        confirmVariant="danger"
      />
    </div>
  );
}
