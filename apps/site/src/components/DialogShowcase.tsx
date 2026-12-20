import React, { useState } from "react";
import {
  useActionFeedback,
  Button,
  ColorPicker,
  AlertDialog,
  Dialog,
  Icon,
  Input,
  Select,
  Switch,
  useForm,
} from "utsuri";

const ROLE_OPTIONS = [
  { value: "viewer", label: "Viewer · Read-only" },
  { value: "editor", label: "Editor · Write & Publish" },
  { value: "admin", label: "Admin · Full Access" },
];

const REGION_OPTIONS = [
  { value: "ap-northeast-1", label: "Tokyo (ap-northeast-1)" },
  { value: "us-west-2", label: "Oregon (us-west-2)" },
  { value: "eu-central-1", label: "Frankfurt (eu-central-1)" },
];

export function DialogShowcase() {
  const release = useActionFeedback();
  const deletion = useActionFeedback();
  const cluster = useActionFeedback();

  // Tier 3 (TanStack Form inside Dialog)
  const [lastCreated, setLastCreated] = useState("No workspace created yet");
  const form = useForm({
    defaultValues: {
      name: "utsuri-studio-prod",
      role: "editor",
      auditLog: true,
    },
    onSubmit: ({ value }) => {
      const msg = `Created "${value.name}" (${value.role}, audit: ${value.auditLog ? "on" : "off"})`;
      setLastCreated(msg);
    },
  });

  // Tier 4 (Nested Select & ColorPicker inside Dialog — Portal stacking)
  const [region, setRegion] = useState("ap-northeast-1");
  const [accent, setAccent] = useState("#458588");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Standard Modal Dialog
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Centered modal with translucent backdrop, scroll lock, <code>Escape</code> dismissal, and
            automatic focus restoration to the trigger.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div className="site-row">
            <Dialog
              motion="flip"
              trigger="Release Notes (FLIP Left)"
              title="Utsuri v0.1"
              description="Origin-Biased FLIP emerges smoothly from the left trigger button toward viewport center without distorting aspect ratio."
              cancelLabel="Close"
              confirmLabel="Acknowledge"
              onConfirm={() => release.report("Release notes acknowledged.")}
            >
              <div className="ut-callout" data-tone="accent" style={{ marginTop: 4 }}>
                <strong>Origin-Biased FLIP</strong>
                <span className="ut-muted">
                  Uses GPU-composited --ut-flip-x / --ut-flip-y + spring settle (260ms) with zero layout
                  shift.
                </span>
              </div>
            </Dialog>
            {release.feedback}

            <Dialog
              motion="scale"
              trigger="Centered Scale (motion='scale')"
              title="Centered Scale Modal"
              description="Classic centered vertical rise (0px X offset) for system-triggered dialogs without a spatial trigger."
              cancelLabel="Close"
              confirmLabel="Got It"
            />
          </div>

          <Dialog
            motion="flip"
            trigger="Inspect (FLIP Right)"
            title="Emerged from Right Trigger"
            description="Notice how the modal glides in from the right edge trigger and retracts back toward it on Escape."
            cancelLabel="Close"
            confirmLabel="Done"
          />
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Destructive Safety</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Cancel-First Focus &amp; Inline Feedback
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            <code>initialFocus=&quot;[data-cancel]&quot;</code> puts keyboard focus on <strong>Cancel</strong>{" "}
            so pressing <code>Enter</code> never triggers accidental deletion.
          </p>
        </div>

        <div className="site-row">
          <AlertDialog
            trigger={
              <>
                <Icon name="trash" size="sm" /> Delete Preset
              </>
            }
            triggerVariant="danger"
            title="Delete custom .itermcolors preset?"
            description="This removes the preset from local storage. Built-in presets remain untouched."
            cancelLabel="Keep Preset"
            confirmLabel="Delete Permanently"
            confirmVariant="danger"
            onConfirm={() => deletion.report("Custom preset removed.")}
          />
        </div>
        {deletion.feedback}
      </section>

      {/* Tier 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 3 · Controlled Form</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            TanStack Form Inside Dialog
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Combines <code>useForm</code> with <code>Input</code>, <code>Select</code>, and{" "}
            <code>Switch</code> inside a modal workflow.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Dialog
            trigger={
              <>
                <Icon name="plus" size="sm" /> Create Workspace
              </>
            }
            triggerVariant="primary"
            title="New Workspace"
            description="Configure a workspace slug and default member role."
            cancelLabel="Cancel"
            confirmLabel="Create Workspace"
            confirmVariant="primary"
            onConfirm={() => {
              void form.handleSubmit();
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 6 }}>
              <form.Field name="name">
                {(field) => (
                  <div className="ut-field">
                    <label className="ut-field-label" htmlFor="dlg-ws-name">
                      Workspace Slug
                    </label>
                    <Input
                      id="dlg-ws-name"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder="e.g. utsuri-studio-prod"
                    />
                  </div>
                )}
              </form.Field>

              <form.Field name="role">
                {(field) => (
                  <Select
                    name="dlg-ws-role"
                    label="Default Member Role"
                    value={field.state.value}
                    onValueChange={field.handleChange}
                    options={ROLE_OPTIONS}
                  />
                )}
              </form.Field>

              <form.Field name="auditLog">
                {(field) => (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: 4,
                    }}
                  >
                    <span style={{ fontSize: "0.86rem" }}>Enable Audit Logging</span>
                    <Switch
                      checked={field.state.value}
                      onCheckedChange={field.handleChange}
                      aria-label="Enable Audit Logging"
                    />
                  </div>
                )}
              </form.Field>
            </div>
          </Dialog>
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            {lastCreated}
          </output>
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Nested Portal Overlays Inside Dialog
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Open <code>Select</code> or <code>ColorPicker</code> inside this dialog — both render in portals
            above the modal without manual <code>z-index</code> hacks.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Dialog
            trigger={
              <>
                <Icon name="sliders-horizontal" size="sm" /> Region &amp; Accent Config
              </>
            }
            title="Cluster Region & Accent"
            description="Test nested controls inside a modal dialog."
            cancelLabel="Discard"
            confirmLabel="Apply Settings"
            confirmVariant="primary"
            onConfirm={() => cluster.report(`Updated cluster in ${region} with ${accent}.`)}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 6 }}>
              <Select
                name="dlg-region"
                label="Deployment Region"
                value={region}
                onValueChange={setRegion}
                options={REGION_OPTIONS}
              />
              <ColorPicker
                label="Environment Accent"
                meta="OKLCH"
                value={accent}
                onValueChange={setAccent}
                presets={["#458588", "#3a94c5", "#1e66f5", "#b57614", "#cc241d"]}
              />
            </div>
          </Dialog>
          <Button
            variant="ghost"
            onClick={() => {
              setRegion("ap-northeast-1");
              setAccent("#458588");
            }}
          >
            Reset Defaults
          </Button>
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            {region} · {accent}
          </output>
        </div>
        {cluster.feedback}
      </section>
    </div>
  );
}
