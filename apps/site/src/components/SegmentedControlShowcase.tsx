import React, { useState } from "react";
import { useActionFeedback, BarChart, Button, SegmentedControl, Select } from "utsuri";

const METRIC_DATA = {
  "7d": [
    { label: "Mon", value: 42 },
    { label: "Tue", value: 58 },
    { label: "Wed", value: 51 },
    { label: "Thu", value: 74 },
    { label: "Fri", value: 66 },
  ],
  "30d": [
    { label: "W1", value: 180 },
    { label: "W2", value: 220 },
    { label: "W3", value: 195 },
    { label: "W4", value: 264 },
  ],
  "90d": [
    { label: "Q1", value: 540 },
    { label: "Q2", value: 690 },
    { label: "Q3", value: 812 },
  ],
} as const;

export function SegmentedControlShowcase() {
  const save = useActionFeedback();

  // Tier 1
  const [surfaceMode, setSurfaceMode] = useState("operate");

  // Tier 2
  const [density, setDensity] = useState<"compact" | "standard" | "relaxed">("standard");

  // Tier 3 & 4 (Live chart range + toolbar alignment)
  const [range, setRange] = useState<"7d" | "30d" | "90d">("7d");
  const [cluster, setCluster] = useState("ap-east");

  const padMap = { compact: 8, standard: 14, relaxed: 22 } as const;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Single-Selection Morph Capsule
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Best for 2–4 mutually exclusive view modes where every option stays visible at a glance.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <SegmentedControl
            value={surfaceMode}
            onValueChange={setSurfaceMode}
            aria-label="Surface mode"
            options={[
              { value: "operate", label: "Operate" },
              { value: "editorial", label: "Editorial" },
              { value: "stage", label: "Stage" },
            ]}
          />
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            mode: {surfaceMode}
          </output>
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Live Density Control</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Instant Preview Feedback
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Switching density updates the preview card padding immediately with zero layout jank on the
            control itself.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 460 }}>
          <SegmentedControl<"compact" | "standard" | "relaxed">
            value={density}
            onValueChange={setDensity}
            aria-label="Preview density"
            options={[
              { value: "compact", label: "Compact" },
              { value: "standard", label: "Standard" },
              { value: "relaxed", label: "Relaxed" },
            ]}
          />
          <div
            style={{
              padding: padMap[density],
              borderRadius: "var(--ut-radius-sm)",
              border: "1px solid var(--ut-border)",
              background: "var(--ut-surface-sunken)",
              transition: "padding 180ms var(--ut-ease-out)",
            }}
          >
            <strong className="ut-display">Density: {density}</strong>
            <p className="ut-muted" style={{ fontSize: "0.82rem", marginTop: 4 }}>
              Internal container padding is <code>{padMap[density]}px</code>.
            </p>
          </div>
        </div>
      </section>

      {/* Tier 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 &amp; 4 · Toolbar &amp; Chart Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Timeframe Switcher + Cluster Select + OKLCH Bar Chart
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Pairs <code>SegmentedControl</code> with <code>Select</code> and <code>Button</code> in a single{" "}
            <code>.ut-toolbar</code> driving live chart data.
          </p>
        </div>

        <div className="ut-toolbar" style={{ alignItems: "center" }}>
          <div style={{ width: 210, flexShrink: 0 }}>
            <SegmentedControl<"7d" | "30d" | "90d">
              value={range}
              onValueChange={setRange}
              aria-label="Timeframe"
              options={[
                { value: "7d", label: "7D" },
                { value: "30d", label: "30D" },
                { value: "90d", label: "90D" },
              ]}
            />
          </div>
          <div style={{ minWidth: 180 }}>
            <Select
              name="seg-cluster"
              label="Cluster"
              hideLabel
              value={cluster}
              onValueChange={setCluster}
              options={[
                { value: "ap-east", label: "Cluster: AP East" },
                { value: "us-west", label: "Cluster: US West" },
                { value: "eu-central", label: "Cluster: EU Central" },
              ]}
            />
          </div>
          <Button variant="primary" onClick={() => save.report(`Demo export · ${range} · ${cluster}`)}>
            Export CSV
          </Button>
        </div>

        {save.feedback}
        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
          }}
        >
          <BarChart data={[...METRIC_DATA[range]]} height={170} />
        </div>
      </section>
    </div>
  );
}
