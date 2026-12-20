import React, { useState } from "react";
import { useActionFeedback, Button, ColorPicker, Slider, Sparkline, Switch, Tabs } from "utsuri";

const LATENCY_SERIES = [22, 19, 25, 18, 16, 21, 15, 14, 17, 13, 15, 12];

export function TabsShowcase() {
  const save = useActionFeedback();

  // Tier 2 (Controlled external navigation)
  const [stepTab, setStepTab] = useState("tokens");
  const stepOrder = ["tokens", "optics", "a11y"] as const;

  // Tier 3 & 4 (Live Workspace Inspector inside Tabs)
  const [opticsOn, setOpticsOn] = useState(true);
  const [rimOpacity, setRimOpacity] = useState(68);
  const [accentHex, setAccentHex] = useState("#458588");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Continuous Light Plane Tabs
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Horizontal sibling of Utsuri's menu and sidebar navigation: shared pointer spotlight, vertical
            fade-to-edge seams on hover, and a gliding accent light wash with a 2px bottom horizon bar.
          </p>
        </div>

        <Tabs
          defaultValue="overview"
          aria-label="Architecture overview tabs"
          items={[
            {
              value: "overview",
              icon: "squares-four",
              label: "Overview",
              content: "One React package includes components, themes, charts, icons, and optics.",
            },
            {
              value: "css",
              icon: "palette",
              label: "Stylesheet",
              content:
                "All base surfaces, typography, and scroll frames work without a single byte of runtime JavaScript.",
            },
            {
              value: "a11y",
              icon: "shield-check",
              label: "Keyboard",
              content: "Use ArrowLeft, ArrowRight, Home, and End to move focus between tab triggers.",
            },
          ]}
        />
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 2 · Controlled State</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Programmatic Sync &amp; Next/Previous Controls
            </h3>
            <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
              External buttons drive the same controlled <code>value</code>, triggering the morph indicator
              smoothly.
            </p>
          </div>
          <div className="site-row" style={{ gap: 6 }}>
            <Button
              variant="ghost"
              onClick={() => {
                const idx = stepOrder.indexOf(stepTab as (typeof stepOrder)[number]);
                setStepTab(stepOrder[(idx - 1 + stepOrder.length) % stepOrder.length] ?? stepOrder[0]);
              }}
            >
              Prev
            </Button>
            <Button
              onClick={() => {
                const idx = stepOrder.indexOf(stepTab as (typeof stepOrder)[number]);
                setStepTab(stepOrder[(idx + 1) % stepOrder.length] ?? stepOrder[0]);
              }}
            >
              Next
            </Button>
          </div>
        </div>

        <Tabs
          value={stepTab}
          onValueChange={setStepTab}
          aria-label="Controlled steps"
          items={[
            {
              value: "tokens",
              label: "1. Tokens",
              content: "Parse .itermcolors palettes and solve WCAG >= 4.5:1 pairs in OKLCH.",
            },
            {
              value: "optics",
              label: "2. Optics",
              content: "Single WebGL2 canvas with 0-FPS idle sleep and automatic CSS fallback.",
            },
            {
              value: "a11y",
              label: "3. Resilience",
              content: "Verify CJK IME composition, reduced motion, and coarse touch targets.",
            },
          ]}
        />
      </section>

      {/* Tier 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 &amp; 4 · Workspace Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Multi-Panel Inspector (Charts + Controls + ColorPicker)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Combine <code>Tabs</code> with <code>Sparkline</code>, <code>Switch</code>, <code>Slider</code>,
            and <code>ColorPicker</code> inside one cohesive surface.
          </p>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
          }}
        >
          <Tabs
            defaultValue="telemetry"
            aria-label="Workspace inspector"
            items={[
              {
                value: "telemetry",
                label: "Telemetry",
                content: (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <strong className="ut-display">Render Frame Budget</strong>
                        <p className="ut-muted" style={{ fontSize: "0.8rem" }}>
                          Median p50 frame time across 12 samples (ms)
                        </p>
                      </div>
                      <span className="ut-badge" data-tone="success">
                        12ms · 0-FPS idle
                      </span>
                    </div>
                    <Sparkline data={LATENCY_SERIES} tone="accent" width={360} height={64} />
                  </div>
                ),
              },
              {
                value: "optics",
                label: "Optics",
                content: (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 14,
                      paddingTop: 6,
                      maxWidth: 380,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "0.86rem" }}>Studio Specular Grazing Rim</span>
                      <Switch
                        checked={opticsOn}
                        onCheckedChange={setOpticsOn}
                        aria-label="Toggle Studio Specular"
                      />
                    </div>
                    <Slider
                      label="Specular Intensity"
                      value={rimOpacity}
                      onValueChange={setRimOpacity}
                      disabled={!opticsOn}
                    />
                  </div>
                ),
              },
              {
                value: "palette",
                label: "Palette",
                content: (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      paddingTop: 6,
                      maxWidth: 340,
                    }}
                  >
                    <ColorPicker
                      label="Accent Anchor"
                      meta="OKLCH"
                      value={accentHex}
                      onValueChange={setAccentHex}
                      presets={["#458588", "#3a94c5", "#b57614", "#cc241d"]}
                    />
                    <div>
                      <Button
                        variant="primary"
                        onClick={() =>
                          save.report(
                            `Applied ${accentHex} with optics ${opticsOn ? rimOpacity + "%" : "off"}.`,
                          )
                        }
                      >
                        Apply Inspector Config
                      </Button>
                      {save.feedback}
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </section>

      {/* Tier 5 */}
      <section id="overflow-tabs" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 5 · Overflow &amp; Scrollable
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Scrollable Tabs with Glass Edges
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Scroll to see the labels soften at each edge. The arrows keep their space and the focused tab
            stays readable.
          </p>
        </div>

        <Tabs
          defaultValue="overview"
          aria-label="Overflow workspace sections"
          items={[
            { value: "overview", label: "Overview", content: "High-level architecture summary for Utsuri." },
            {
              value: "tokens",
              label: "OKLCH Tokens",
              content: "12-step neutral and accent ramps derived from .itermcolors palettes.",
            },
            {
              value: "typography",
              label: "Typography",
              content: "Display serif, UI sans, and tabular monospace scale with optical kerning.",
            },
            {
              value: "optics",
              label: "WebGL2 Optics",
              content: "Single shared canvas with 0-FPS idle sleep and per-corner SDF geometry.",
            },
            {
              value: "motion",
              label: "Motion Curves",
              content: "Spring switches, brief label transitions and anchored overlays.",
            },
            {
              value: "overlays",
              label: "Portal Overlays",
              content: "Viewport Portals and container-scoped (scope='container') modal primitives.",
            },
            {
              value: "accessibility",
              label: "Accessibility",
              content: "WCAG >= 4.5:1 contrast solver, forced-colors support, and 44px coarse targets.",
            },
            {
              value: "labels",
              label: "Control labels",
              content: "Use labels that distinguish controls in the same section.",
            },
            {
              value: "performance",
              label: "Performance",
              content: "The server sends styled markup. Interactive islands hydrate on the client.",
            },
            {
              value: "changelog",
              label: "Changelog",
              content: "Recent releases, migration notes, and breaking-change policies.",
            },
          ]}
        />
      </section>
    </div>
  );
}
