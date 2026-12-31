import React, { useState } from "react";
import {
  useActionFeedback,
  Button,
  ButtonGroup,
  Checkbox,
  Icon,
  Popover,
  Select,
  Slider,
  Switch,
  Tooltip,
} from "utsuri";

export function PopoverShowcase() {
  const save = useActionFeedback();
  const toolbar = useActionFeedback([
    "Copied CSS variables to clipboard.",
    "Exported .itermcolors bundle.",
    "Reset to polarity defaults.",
  ]);

  // Tier 2: Interactive settings popover
  const [gridSnap, setGridSnap] = useState(true);
  const [blurRadius, setBlurRadius] = useState(14);

  // Tier 4: Filter Popover with nested Select + Checkboxes
  const [sortBy, setSortBy] = useState("updated");
  const [onlyPublished, setOnlyPublished] = useState(true);
  const [includeArchived, setIncludeArchived] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Anchored Popover &amp; Non-Interactive Tooltip</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Use <code>Popover</code> for rich interactive panels and <code>Tooltip</code> for brief
            keyboard/hover hints.
          </p>
        </div>

        <div className="site-row">
          <Popover
            trigger="Open Popover"
            title="Anchored Popover"
            description="Positions automatically in a portal with asymmetric enter/exit timing."
          />
          <Tooltip content="Brief non-interactive keyboard/hover hint">
            <Button>
              <Icon name="info" size="sm" /> Hover or Focus Tooltip
            </Button>
          </Tooltip>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Quick Settings Popover (Switch + Slider)</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Keep secondary inspector controls tucked behind a lightweight trigger without opening a full modal
            dialog.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Popover
            trigger={
              <>
                <Icon name="sliders-horizontal" size="sm" /> Canvas Optics
              </>
            }
            title="Canvas Optics"
            description="Changes apply immediately to the active stage."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, margin: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "var(--ut-type-label)" }}>Snap to 4px Grid</span>
                <Switch checked={gridSnap} onCheckedChange={setGridSnap} aria-label="Snap to 4px Grid" />
              </div>
              <Slider
                label="Backdrop Blur (px)"
                value={blurRadius}
                onValueChange={setBlurRadius}
                min={0}
                max={32}
              />
            </div>
          </Popover>
          <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            snap: {gridSnap ? "on" : "off"} · blur: {blurRadius}px
          </output>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Toolbar Actions Paired with Tooltips</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Icon-only or compact actions expose keyboard shortcuts and intent on hover or focus without
            crowding the bar.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <ButtonGroup aria-label="Tooltip action group">
            <Tooltip content="Copy CSS variables (⌘C)">
              <Button
                variant="ghost"
                aria-label="Copy CSS variables"
                onClick={() => toolbar.report("Copied CSS variables to clipboard.")}
              >
                <Icon name="copy" size="sm" />
              </Button>
            </Tooltip>
            <Tooltip content="Download .itermcolors bundle (⌘E)">
              <Button
                variant="ghost"
                aria-label="Download .itermcolors bundle"
                onClick={() => toolbar.report("Exported .itermcolors bundle.")}
              >
                <Icon name="download-simple" size="sm" />
              </Button>
            </Tooltip>
            <Tooltip content="Reset to polarity defaults">
              <Button
                variant="ghost"
                aria-label="Reset to polarity defaults"
                onClick={() => toolbar.report("Reset to polarity defaults.")}
              >
                <Icon name="arrow-counter-clockwise" size="sm" />
              </Button>
            </Tooltip>
          </ButtonGroup>
          {toolbar.feedback}
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Nested <code>Select</code> + Checkboxes Inside Popover
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Demonstrates nested Portal controls inside a filter popover with live filter badge summary and
            inline confirmation.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Popover
            trigger={
              <>
                <Icon name="sliders-horizontal" size="sm" /> Filter (
                {(onlyPublished ? 1 : 0) + (includeArchived ? 1 : 0)})
              </>
            }
            title="Filter Components"
            description="Refine visible items in the workspace."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, margin: "8px 0" }}>
              <Select
                name="pop-sort"
                label="Sort Order"
                value={sortBy}
                onValueChange={setSortBy}
                options={[
                  { value: "updated", label: "Recently Updated" },
                  { value: "name", label: "Alphabetical (A–Z)" },
                  { value: "tier", label: "Complexity Tier" },
                ]}
              />
              <Checkbox
                label="Published packages only"
                checked={onlyPublished}
                onCheckedChange={setOnlyPublished}
              />
              <Checkbox
                label="Include archived prototypes"
                checked={includeArchived}
                onCheckedChange={setIncludeArchived}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button
                  variant="primary"
                  onClick={() =>
                    save.report(`Applied filters · ${sortBy} · ${onlyPublished ? "Published" : "All"}`)
                  }
                >
                  Apply Filters
                </Button>
                {save.feedback}
              </div>
            </div>
          </Popover>
          <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            sort: {sortBy} · published: {String(onlyPublished)} · archived: {String(includeArchived)}
          </output>
        </div>
      </section>
    </div>
  );
}
