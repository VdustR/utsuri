import React, { useState } from "react";
import {
  Swap,
  InlineFeedback,
  Button,
  Checkbox,
  ColorPicker,
  Fieldset,
  Input,
  Select,
  Slider,
  Switch,
  useForm,
  usePendingIndicator,
} from "utsuri";

const emailError = "Please enter a valid email address.";
const nameError = "Theme name must be at least 3 characters.";
const contrastError = "WCAG AA requires a contrast ratio of at least 4.5.";
function SubmitLabel({ pending }: { pending: boolean }) {
  const wait = usePendingIndicator(pending);
  return (
    <Swap
      stateKey={wait === "waiting" || wait === "slow"}
      labels={{ true: "Saving…", false: "Validate & Save" }}
    />
  );
}

export function FormShowcase() {
  // Tier 1: Minimal single-field validated form
  const [quickResult, setQuickResult] = useState("Waiting for submission");
  const quickForm = useForm({
    defaultValues: { email: "" },
    onSubmit: ({ value }) => {
      setQuickResult(`Subscribed ${value.email}`);
    },
  });

  // Tier 2, 3 & 4: Full Multi-Control Settings Form + Fieldset Read-Only Lock
  const [formLocked, setFormLocked] = useState(false);
  const [polarity, setPolarity] = useState("device");
  const [accentHex, setAccentHex] = useState("#458588");
  const [savedSummary, setSavedSummary] = useState<string | null>(null);

  const settingsForm = useForm({
    defaultValues: {
      themeName: "Everforest Studio",
      minContrast: "4.5",
    },
    onSubmit: ({ value }) => {
      const msg = `Saved "${value.themeName}" (WCAG ${value.minContrast}:1 · ${polarity} · ${accentHex})`;
      setSavedSummary(msg);
    },
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal TanStack Form
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Inline Field Validation (<code>useForm</code>)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Real-time validation via <code>@tanstack/react-form</code> with accessible{" "}
            <code>aria-invalid</code> and <code>role=&quot;alert&quot;</code> messaging.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void quickForm.handleSubmit();
          }}
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <quickForm.Field
            name="email"
            validators={{
              onChange: ({ value }) => (!value.includes("@") ? emailError : undefined),
            }}
          >
            {(field) => (
              <div className="ut-field">
                <label className="ut-field-label" htmlFor="fm-email">
                  Release Digest Email
                </label>
                <div className="ut-toolbar">
                  <div style={{ flex: 1 }}>
                    <Input
                      aria-describedby={field.state.meta.errors.length ? "fm-email-error" : undefined}
                      id="fm-email"
                      type="email"
                      placeholder="you@studio.dev"
                      value={field.state.value}
                      aria-invalid={field.state.meta.errors.length > 0 || undefined}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                    />
                  </div>
                  <Button type="submit" variant="primary">
                    Subscribe
                  </Button>
                </div>
                <Swap className="ut-field-error" reserve={[emailError]}>
                  {field.state.meta.errors[0] && (
                    <span id="fm-email-error" role="alert">
                      {String(field.state.meta.errors[0])}
                    </span>
                  )}
                </Swap>
              </div>
            )}
          </quickForm.Field>
          <InlineFeedback>{quickResult}</InlineFeedback>
        </form>
      </section>

      {/* Tier 2, 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 480 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2–4 · Full Settings Form + Cascading Lock
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            <code>Fieldset</code> Read-Only Mode + Multi-Control Composition
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Combines <code>Input</code>, <code>Select</code>, <code>Slider</code>, <code>ColorPicker</code>,
            and <code>Checkbox</code> under one Ant Design-style cascading <code>Fieldset</code>.
          </p>
        </div>

        <label
          className="site-row"
          style={{
            justifyContent: "space-between",
            padding: "10px 12px",
            borderRadius: "var(--ut-radius-sm)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-canvas)",
          }}
        >
          <span>
            <strong>Lock Entire Form</strong>
            <span className="ut-muted" style={{ display: "block", fontSize: "0.78rem" }}>
              Propagates <code>disabled</code> via <code>DisabledContext</code>; local{" "}
              <code>disabled=&#123;false&#125;</code> overrides stay active.
            </span>
          </span>
          <Switch aria-label="Lock entire form" checked={formLocked} onCheckedChange={setFormLocked} />
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void settingsForm.handleSubmit();
          }}
        >
          <Fieldset disabled={formLocked} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <settingsForm.Field
              name="themeName"
              validators={{
                onChange: ({ value }) => (value.trim().length < 3 ? nameError : undefined),
              }}
            >
              {(field) => (
                <div className="ut-field">
                  <label className="ut-field-label" htmlFor="fm-theme-name">
                    Theme Preset Name
                  </label>
                  <Input
                    aria-describedby={field.state.meta.errors.length ? "fm-theme-name-error" : undefined}
                    id="fm-theme-name"
                    value={field.state.value}
                    aria-invalid={field.state.meta.errors.length > 0 || undefined}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  <Swap className="ut-field-error" reserve={[nameError]}>
                    {field.state.meta.errors[0] && (
                      <span id="fm-theme-name-error" role="alert">
                        {String(field.state.meta.errors[0])}
                      </span>
                    )}
                  </Swap>
                </div>
              )}
            </settingsForm.Field>

            <settingsForm.Field
              name="minContrast"
              validators={{
                onChange: ({ value }) => {
                  const num = Number(value);
                  return !Number.isFinite(num) || num < 4.5 ? contrastError : undefined;
                },
              }}
            >
              {(field) => (
                <div className="ut-field">
                  <label className="ut-field-label" htmlFor="fm-min-contrast">
                    Minimum WCAG Contrast
                  </label>
                  <Input
                    aria-describedby={field.state.meta.errors.length ? "fm-min-contrast-error" : undefined}
                    id="fm-min-contrast"
                    className="ut-mono"
                    value={field.state.value}
                    aria-invalid={field.state.meta.errors.length > 0 || undefined}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                  <Swap className="ut-field-error" reserve={[contrastError]}>
                    {field.state.meta.errors[0] && (
                      <span id="fm-min-contrast-error" role="alert">
                        {String(field.state.meta.errors[0])}
                      </span>
                    )}
                  </Swap>
                </div>
              )}
            </settingsForm.Field>

            <Select
              name="fm-polarity"
              label="Default Polarity"
              value={polarity}
              onValueChange={setPolarity}
              options={[
                { value: "device", label: "System (prefers-color-scheme)" },
                { value: "dark", label: "Dark (Gruvbox)" },
                { value: "light", label: "Light (Rosé Pine Dawn)" },
              ]}
            />

            <Slider label="Studio Specular Intensity" defaultValue={68} />

            <ColorPicker
              label="Primary Accent Anchor"
              meta="OKLCH"
              value={accentHex}
              onValueChange={setAccentHex}
              presets={["#458588", "#3a94c5", "#b57614", "#cc241d"]}
            />

            <Checkbox label="Auto-sync preferences to localStorage (utsuri-preferences)" defaultChecked />

            <settingsForm.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting] as const}>
              {([canSubmit, isSubmitting]) => (
                <div className="site-row">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={formLocked || (!canSubmit && !isSubmitting)}
                    pending={isSubmitting}
                  >
                    <SubmitLabel pending={isSubmitting} />
                  </Button>
                  <Button variant="ghost" disabled={false} onClick={() => setFormLocked(false)}>
                    Unlock (Local Override)
                  </Button>
                  <InlineFeedback reserve={["Saved Everforest Studio (WCAG 4.5:1 · device · #458588)"]}>
                    {savedSummary}
                  </InlineFeedback>
                </div>
              )}
            </settingsForm.Subscribe>
          </Fieldset>
        </form>
      </section>
    </div>
  );
}
