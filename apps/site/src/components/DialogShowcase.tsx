import React, { useState } from "react";
import {
  useActionFeedback,
  Button,
  Checkbox,
  ColorPicker,
  AlertDialog,
  Dialog,
  Icon,
  InlineFeedback,
  Input,
  Select,
  Slider,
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

function DialogPreview() {
  const [width, setWidth] = useState(360);
  const [length, setLength] = useState("long");
  const [layout, setLayout] = useState<"auto" | "center" | "sheet" | "fullscreen">("auto");
  return (
    <section style={{ display: "grid", gap: 12, minWidth: 0 }}>
      <h3 className="ut-display site-example-title">One dialog, different spaces</h3>
      <p>
        Start with Dialog. It centers when there’s room, opens from the bottom in narrow spaces and fills
        short windows. Resize the frame while editing to keep your draft in view.
      </p>
      <Slider label="Maximum frame width (px)" min={300} max={800} value={width} onValueChange={setWidth} />
      <div className="site-row" style={{ flexWrap: "wrap" }}>
        <Select
          label="Content"
          options={[
            { label: "Short", value: "short" },
            { label: "Long", value: "long" },
          ]}
          value={length}
          onValueChange={setLength}
        />
        <Select
          label="Presentation"
          options={["auto", "center", "sheet", "fullscreen"].map((value) => ({ value, label: value }))}
          value={layout}
          onValueChange={(v) => {
            if (v === "auto" || v === "center" || v === "sheet" || v === "fullscreen") setLayout(v);
          }}
        />
      </div>
      <p>
        Drag the title or press Enter on Expand or Collapse. Tab through the controls and press Escape to
        return to the trigger.
      </p>
      <div
        style={{
          position: "relative",
          isolation: "isolate",
          width: "100%",
          maxWidth: width,
          height: 560,
          overflow: "hidden",
          border: "1px solid var(--ut-border-strong)",
          borderRadius: "var(--ut-radius-lg)",
          display: "grid",
          placeItems: "center",
          background: "var(--ut-surface-sunken)",
        }}
      >
        <Dialog
          scope="container"
          {...(layout === "auto" ? {} : { presentation: layout })}
          trigger="Edit project"
          title="Project settings"
        >
          <label>
            Project name
            <Input defaultValue="Studio" />
          </label>
          {length === "long" &&
            Array.from({ length: 12 }, (_, i) => (
              <label key={i}>
                Milestone {i + 1}
                <Input />
              </label>
            ))}
        </Dialog>
      </div>
      <p>
        Omit <code>presentation</code> for automatic sizing. To keep the previous centered layout, set{" "}
        <code>presentation="center"</code>. Choose <code>"sheet"</code> or <code>"fullscreen"</code> only when
        the task calls for it. AlertDialog stays centered.
      </p>
    </section>
  );
}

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

  // Async & cancelable confirmation demo
  const asyncFeedback = useActionFeedback([
    "Published release tag v0.2.0.",
    "Enter a release tag before publishing.",
    "Network timeout. Try again.",
  ]);
  const [releaseTag, setReleaseTag] = useState("v0.2.0");
  const [simulateError, setSimulateError] = useState(false);
  const [tagError, setTagError] = useState("");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Standard Modal Dialog</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Adaptive modal with translucent backdrop, scroll lock, <code>Escape</code> dismissal, and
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
        {release.feedback}
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Cancel-First Focus &amp; Inline Feedback</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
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

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">TanStack Form Inside Dialog</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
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
                    <span style={{ fontSize: "var(--ut-type-label)" }}>Enable Audit Logging</span>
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
          <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            {lastCreated}
          </output>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Nested Portal Overlays Inside Dialog</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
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
          <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            {region} · {accent}
          </output>
        </div>
        {cluster.feedback}
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Async &amp; Cancelable Confirmation</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Return <code>false</code> to block dismissal on validation errors, or return a{" "}
            <code>Promise</code> to keep the Confirm button pending until the request resolves.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Dialog
            trigger={
              <>
                <Icon name="upload-simple" size="sm" /> Publish Release
              </>
            }
            triggerVariant="warning"
            title="Publish release tag"
            description="Clear the tag to see validation keep the dialog open, or toggle a simulated failure."
            cancelLabel="Cancel"
            confirmLabel="Publish"
            confirmVariant="primary"
            onConfirm={async () => {
              const trimmed = releaseTag.trim();
              if (!trimmed) {
                setTagError("Enter a release tag before publishing.");
                return false;
              }
              setTagError("");
              await new Promise((resolve) => setTimeout(resolve, 450));
              if (simulateError) {
                setTagError("Network timeout. Try again.");
                return false;
              }
              asyncFeedback.report(`Published release tag ${trimmed}.`);
              return true;
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 6 }}>
              <div className="ut-field">
                <label className="ut-field-label" htmlFor="dlg-release-tag">
                  Release tag
                </label>
                <Input
                  id="dlg-release-tag"
                  value={releaseTag}
                  onChange={(e) => {
                    setReleaseTag(e.target.value);
                    if (tagError) setTagError("");
                  }}
                  placeholder="e.g. v0.2.0"
                />
                <InlineFeedback
                  error={Boolean(tagError)}
                  reserve={["Enter a release tag before publishing.", "Network timeout. Try again."]}
                >
                  {tagError}
                </InlineFeedback>
              </div>
              <Checkbox
                label="Simulate network timeout"
                checked={simulateError}
                onCheckedChange={(checked) => {
                  setSimulateError(checked);
                  setTagError("");
                }}
              />
            </div>
          </Dialog>
          {asyncFeedback.feedback}
        </div>
      </section>
      <DialogPreview />
    </div>
  );
}
