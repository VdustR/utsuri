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

  // Tier 2: Interactive settings popover
  const [gridSnap, setGridSnap] = useState(true);
  const [blurRadius, setBlurRadius] = useState(14);

  // Tier 4: Filter Popover with nested Select + Checkboxes
  const [sortBy, setSortBy] = useState("updated");
  const [onlyPublished, setOnlyPublished] = useState(true);
  const [includeArchived, setIncludeArchived] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Anchored Popover &amp; Non-Interactive Tooltip
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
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
          <Tooltip content="Brief non-interactive keyboard/hover hint">Hover or Focus Tooltip</Tooltip>
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Interactive Controls</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Quick Settings Popover (Switch + Slider)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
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
                <span style={{ fontSize: "0.85rem" }}>Snap to 4px Grid</span>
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
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            snap: {gridSnap ? "on" : "off"} · blur: {blurRadius}px
          </output>
        </div>
      </section>

      {/* Tier 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 3 · Accessible Icon Hints</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Toolbar Actions Paired with Tooltips
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Icon-only or compact actions expose keyboard shortcuts and intent on hover or focus without
            crowding the bar.
          </p>
        </div>

        <div className="site-row">
          <ButtonGroup aria-label="Tooltip action group">
            <Tooltip content="Copy CSS variables (⌘C)">
              <Icon name="copy" size="sm" />
            </Tooltip>
            <Tooltip content="Download .itermcolors bundle (⌘E)">
              <Icon name="download-simple" size="sm" />
            </Tooltip>
            <Tooltip content="Reset to polarity defaults">
              <Icon name="arrow-counter-clockwise" size="sm" />
            </Tooltip>
          </ButtonGroup>
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Filter Popover Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Nested <code>Select</code> + Checkboxes Inside Popover
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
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
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            sort: {sortBy} · published: {String(onlyPublished)} · archived: {String(includeArchived)}
          </output>
        </div>
      </section>
    </div>
  );
}
