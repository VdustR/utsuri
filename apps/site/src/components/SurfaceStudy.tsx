import React, { useState } from "react";
import { Card, Dialog, Popover, Select, Tooltip } from "utsuri";

const surfaces = [
  { value: "canvas", label: "Canvas" },
  { value: "surface-sunken", label: "Sunken" },
  { value: "surface-raised", label: "Raised" },
];

export function SurfaceStudy() {
  const [surface, setSurface] = useState("surface-sunken");
  const [draft, setDraft] = useState(surface);
  const [open, setOpen] = useState(false);
  return (
    <div className="site-surface-study" style={{ background: `var(--ut-${surface})` }}>
      <Card>
        <h3 className="ut-display">Compare surface depth</h3>
        <p>Change the background behind this card. Open the hint or popover to compare their edges.</p>
        <output className="ut-mono">Background · --ut-{surface}</output>
        <div className="site-row">
          <Tooltip content="A small shadow separates a hint from its trigger.">Hint</Tooltip>
          <Popover
            trigger="View layers"
            title="Anchored panel"
            description="A medium shadow lifts this panel above the card. The page stays interactive."
          />
          <Dialog
            open={open}
            onOpenChange={(next) => {
              if (next) setDraft(surface);
              setOpen(next);
            }}
            trigger="Change background"
            title="Card background"
            description="The dialog uses a large shadow. The list opens above it with a medium shadow."
            confirmLabel="Apply"
            onConfirm={() => setSurface(draft)}
          >
            <Select
              name="background"
              label="Surface"
              value={draft}
              onValueChange={setDraft}
              options={surfaces}
            />
          </Dialog>
        </div>
      </Card>
    </div>
  );
}
