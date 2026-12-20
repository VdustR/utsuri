import React, { useState } from "react";
import {
  useActionFeedback,
  CopyButton,
  Button,
  ColorPicker,
  AlertDialog,
  Drawer,
  Fieldset,
  Icon,
  Input,
  Select,
  Switch,
} from "utsuri";

const ENV_OPTIONS = [
  { value: "production", label: "Production (ap-northeast-1)" },
  { value: "staging", label: "Staging (us-west-2)" },
  { value: "preview", label: "Preview (ephemeral)" },
];

export function DrawerShowcase() {
  const destination = useActionFeedback();
  const service = useActionFeedback();
  const deployment = useActionFeedback();

  // Tier 2
  const [leftOpen, setLeftOpen] = useState(false);
  const [bottomOpen, setBottomOpen] = useState(false);

  // Tier 3 (Scrollable Form Drawer + Fieldset Lock)
  const [formOpen, setFormOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [serviceName, setServiceName] = useState("utsuri-optics-edge");
  const [env, setEnv] = useState("production");

  // Tier 4 (Nested Select + ColorPicker + Confirmation Dialog inside Drawer)
  const [layeredOpen, setLayeredOpen] = useState(false);
  const [themeAccent, setThemeAccent] = useState("#458588");
  const [targetEnv, setTargetEnv] = useState("staging");

  // Tier 5 (Container-Scoped Drawer inside .ut-app-frame)
  const [containedOpen, setContainedOpen] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Right-Edge Inspector Drawer
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Default <code>side=&quot;right&quot;</code> modal sheet with scroll lock, asymmetric slide timing,
            and <code>Escape</code> focus restoration.
          </p>
        </div>

        <div className="site-row">
          <Drawer
            trigger="Open Inspector"
            title="Token Inspector"
            description="Inspect resolved OKLCH ramps and optical properties without leaving the current canvas."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
              <div className="ut-callout" data-tone="accent">
                <strong>Surface Contrast</strong>
                <span className="ut-muted">
                  All text pairs solve for WCAG &ge; 4.5:1 across light and dark polarities.
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                <span className="ut-muted">Optics Engine</span>
                <span className="ut-mono">WebGL2 · 0-FPS idle</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                <span className="ut-muted">Stacking Layer</span>
                <span className="ut-mono">--ut-z-modal (300)</span>
              </div>
            </div>
          </Drawer>
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Edge Placement</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Left, Right, and Bottom Sheets
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            One component adapts to mobile navigation (<code>left</code>), desktop inspectors (
            <code>right</code>), and touch action sheets (<code>bottom</code>).
          </p>
        </div>

        <div className="site-row">
          <Drawer
            open={leftOpen}
            onOpenChange={setLeftOpen}
            side="left"
            trigger={
              <>
                <Icon name="sidebar-simple" size="sm" /> Left Navigation
              </>
            }
            title="Workspace Navigation"
            description="Matches Utsuri's mobile navigation drawer pattern."
          >
            <nav className="ut-nav" aria-label="Workspace navigation" style={{ marginTop: 8 }}>
              <div className="ut-nav-group">
                <span className="ut-nav-heading">Workspace</span>
                {["Foundations", "Color & Tokens", "Studio Optics", "Components"].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    className="ut-nav-link"
                    aria-current={idx === 0 ? "page" : undefined}
                    onClick={() => {
                      setLeftOpen(false);
                      destination.report(`Selected ${label}.`);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </nav>
          </Drawer>

          <Drawer
            side="right"
            trigger="Right Inspector"
            title="Detail Inspector"
            description="Anchored to the trailing edge for contextual editing."
          >
            <p className="ut-muted" style={{ fontSize: "0.85rem", marginTop: 8 }}>
              Use right-edge drawers when the user needs to preserve their scroll position in a data table or
              canvas behind the sheet.
            </p>
          </Drawer>

          <Drawer
            open={bottomOpen}
            onOpenChange={setBottomOpen}
            side="bottom"
            trigger="Bottom Sheet"
            title="Quick Actions"
            description="Thumb-friendly bottom sheet for mobile and touch workflows."
          >
            <div className="site-row" style={{ marginTop: 8 }}>
              <CopyButton variant="primary" label="Copy Share Link" value={() => window.location.href} />
              <Button
                onClick={() => {
                  setBottomOpen(false);
                  destination.report("Demo theme export prepared.");
                }}
              >
                Export Theme
              </Button>
            </div>
          </Drawer>
        </div>
        {destination.feedback}
      </section>

      {/* Tier 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 3 · Scrollable Form + Context Lock</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Editor Drawer with Cascading <code>Fieldset</code>
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Combines a scrollable form body, read-only permission lock via <code>Fieldset</code>, and footer
            save actions.
          </p>
        </div>

        <div className="site-row">
          <Drawer
            open={formOpen}
            onOpenChange={setFormOpen}
            side="right"
            trigger={
              <>
                <Icon name="sliders-horizontal" size="sm" /> Edit Service Config
              </>
            }
            triggerVariant="primary"
            title="Service Configuration"
            description="Toggle Read-Only Lock to test cascading DisabledContext inside a drawer."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 10px",
                  borderRadius: "var(--ut-radius-sm)",
                  background: "var(--ut-surface-sunken)",
                }}
              >
                <span style={{ fontSize: "0.84rem" }}>Read-Only Lock</span>
                <Switch checked={locked} onCheckedChange={setLocked} aria-label="Toggle Read-Only Lock" />
              </div>

              <Fieldset disabled={locked} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="ut-field">
                  <label className="ut-field-label" htmlFor="drw-svc-name">
                    Service Name
                  </label>
                  <Input
                    id="drw-svc-name"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                  />
                </div>

                <Select
                  name="drw-svc-env"
                  label="Target Environment"
                  value={env}
                  onValueChange={setEnv}
                  options={ENV_OPTIONS}
                />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.85rem" }}>Zero-FOUC SSR Script</span>
                  <Switch defaultChecked aria-label="Zero-FOUC SSR Script" />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 8 }}>
                  <Button disabled={false} variant="ghost" onClick={() => setFormOpen(false)}>
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => {
                      setFormOpen(false);
                      service.report(`Saved ${serviceName} (${env}).`);
                    }}
                  >
                    Save Changes
                  </Button>
                </div>
              </Fieldset>
            </div>
          </Drawer>
        </div>
        {service.feedback}
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Layered Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Drawer + Portal Popovers + Nested Dialog
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Demonstrates full multi-layer stacking: a Drawer hosting <code>Select</code>,{" "}
            <code>ColorPicker</code>, and a destructive <code>AlertDialog</code> confirmation.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Drawer
            open={layeredOpen}
            onOpenChange={setLayeredOpen}
            side="right"
            trigger="Open Layered Drawer"
            title="Theme Deployment Sheet"
            description="Open the Select, Color Picker, or Reset Dialog inside this drawer."
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
              <Select
                name="drw-layer-env"
                label="Deployment Channel"
                value={targetEnv}
                onValueChange={setTargetEnv}
                options={ENV_OPTIONS}
              />

              <ColorPicker
                label="Brand Accent"
                meta="OKLCH"
                value={themeAccent}
                onValueChange={setThemeAccent}
                presets={["#458588", "#3a94c5", "#b57614", "#cc241d"]}
              />

              <hr style={{ border: 0, borderTop: "1px solid var(--ut-border)", margin: "4px 0" }} />

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <AlertDialog
                  trigger="Reset Theme"
                  triggerVariant="danger"
                  title="Reset theme overrides?"
                  description="Restores the default Gruvbox / Rosé Pine Dawn polarity pair."
                  cancelLabel="Cancel"
                  confirmLabel="Reset"
                  confirmVariant="danger"
                  onConfirm={() => {
                    setThemeAccent("#458588");
                    setTargetEnv("staging");
                  }}
                />
                <Button
                  variant="primary"
                  onClick={() => {
                    setLayeredOpen(false);
                    deployment.report(`Published ${themeAccent} to ${targetEnv}.`);
                  }}
                >
                  Deploy
                </Button>
              </div>
            </div>
          </Drawer>
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            {targetEnv} · {themeAccent}
          </output>
        </div>
        {deployment.feedback}
      </section>

      {/* Tier 5 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 5 · Container-Scoped Overlay
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Bounded App-Frame Drawer (<code>scope="container"</code>)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Confines the backdrop and sliding drawer strictly inside <code>.ut-app-frame</code> using{" "}
            <code>modal="trap-focus"</code> and inline positioning so outer page chrome remains unobstructed.
          </p>
        </div>

        <div
          className="ut-app-frame"
          style={{
            minHeight: 260,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <strong style={{ fontSize: "0.92rem" }}>Embedded Preview Workspace</strong>
              <p className="ut-muted" style={{ fontSize: "0.8rem", margin: "2px 0 0" }}>
                Opening the drawer below stays clipped within this rounded frame.
              </p>
            </div>
            <Drawer
              open={containedOpen}
              onOpenChange={setContainedOpen}
              side="left"
              scope="container"
              trigger="Open Scoped Drawer"
              title="Frame Navigation"
              description="Confined to .ut-app-frame — outer page stays interactive."
            >
              <nav className="ut-nav" aria-label="Frame navigation" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="ut-nav-link"
                  aria-current="page"
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => setContainedOpen(false)}
                >
                  <Icon name="squares-four" size="sm" selected /> Overview
                </button>
                <button
                  type="button"
                  className="ut-nav-link"
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => setContainedOpen(false)}
                >
                  <Icon name="palette" size="sm" /> Tokens
                </button>
                <button
                  type="button"
                  className="ut-nav-link"
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => setContainedOpen(false)}
                >
                  <Icon name="gear-six" size="sm" /> Settings
                </button>
              </nav>
            </Drawer>
          </div>
          <p className="ut-mono ut-muted" style={{ fontSize: "0.74rem", margin: 0 }}>
            scope="container" · position: absolute · modal="trap-focus"
          </p>
        </div>
      </section>
    </div>
  );
}
