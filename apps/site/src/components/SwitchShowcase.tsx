import React, { useState } from "react";
import { Swap, useActionFeedback, Button, Fieldset, Select, Slider, Switch } from "utsuri";

export function SwitchShowcase() {
  const save = useActionFeedback([
    "Saved alerts · Contrast off · Bundle off",
    "Saved with all alerts muted.",
  ]);

  // Tier 1
  const [optics, setOptics] = useState(true);

  // Tier 2 & 3: Parent Switch controlling dependent sub-controls
  const [autoSync, setAutoSync] = useState(true);

  // Tier 4: Settings Card with Master Switch
  const [alertsMaster, setAlertsMaster] = useState(true);
  const [contrastAlert, setContrastAlert] = useState(true);
  const [bundleAlert, setBundleAlert] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Spring Thumb Toggle Switch
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Use <code>Switch</code> for binary settings that take effect immediately without a separate submit
            step.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="site-row">
            <Switch checked={optics} onCheckedChange={setOptics} aria-label="Studio Specular Optics" />
            <span>
              <Swap
                stateKey={optics}
                labels={{
                  true: "Studio Specular Optics (Enabled)",
                  false: "Studio Specular Optics (CSS Fallback)",
                }}
              />
            </span>
          </div>
          <div className="site-row">
            <Switch checked={true} onCheckedChange={() => {}} disabled aria-label="Locked switch" />
            <span className="ut-muted">Disabled On (Policy enforced)</span>
          </div>
        </div>
      </section>

      {/* Tier 2 & 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 460 }}>
        <div>
          <span className="ut-badge">Tier 2 &amp; 3 · Dependent Sub-Controls</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Parent Switch Gating <code>Fieldset</code>
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Turning off <strong>Auto-Sync</strong> cascades <code>disabled</code> down to the child{" "}
            <code>Slider</code> and <code>Select</code> automatically.
          </p>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <strong className="ut-display">Auto-Sync Preferences</strong>
              <p className="ut-muted" style={{ fontSize: "0.8rem" }}>
                Replicate theme changes across tabs
              </p>
            </div>
            <Switch checked={autoSync} onCheckedChange={setAutoSync} aria-label="Enable Auto-Sync" />
          </div>

          <Fieldset disabled={!autoSync} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Slider label="Sync Debounce (seconds)" defaultValue={30} min={5} max={120} step={5} />
            <Select
              name="sw-region"
              label="Primary Edge Region"
              defaultValue="ap-east"
              options={[
                { value: "ap-east", label: "Asia Pacific (Taipei)" },
                { value: "us-west", label: "US West (Oregon)" },
                { value: "eu-central", label: "Europe (Frankfurt)" },
              ]}
            />
          </Fieldset>
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 460 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Notification Preferences Card
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Master Toggle + Granular Channels
          </h3>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>All System Alerts</strong>
            <Switch checked={alertsMaster} onCheckedChange={setAlertsMaster} aria-label="All System Alerts" />
          </div>
          <hr style={{ border: 0, borderTop: "1px solid var(--ut-border)", margin: 0 }} />
          <Fieldset disabled={!alertsMaster} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.86rem" }}>WCAG Contrast Regression Warnings</span>
              <Switch
                checked={contrastAlert}
                onCheckedChange={setContrastAlert}
                aria-label="Contrast Warnings"
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "0.86rem" }}>Bundle Size Budget Alerts</span>
              <Switch checked={bundleAlert} onCheckedChange={setBundleAlert} aria-label="Bundle Alerts" />
            </div>
          </Fieldset>
          <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
            <Button
              variant="primary"
              onClick={() =>
                save.report(
                  alertsMaster
                    ? `Saved alerts · Contrast ${contrastAlert ? "on" : "off"} · Bundle ${bundleAlert ? "on" : "off"}`
                    : "Saved with all alerts muted.",
                )
              }
            >
              Save Notification Rules
            </Button>
          </div>
        </div>
        {save.feedback}
      </section>
    </div>
  );
}
