import React, { useState } from "react";
import { useActionFeedback, Button, Fieldset, RadioGroup, Switch } from "utsuri";

const PLAN_SUMMARY = {
  starter: { price: "$0 / mo", detail: "Static CSS tokens + 1 workspace" },
  studio: { price: "$24 / mo", detail: "WebGL2 Studio Specular + unlimited presets" },
  enterprise: { price: "Custom", detail: "SSO, audit logs, and dedicated edge CDN" },
};

export function RadioGroupShowcase() {
  const save = useActionFeedback();

  // Tier 1
  const [density, setDensity] = useState("standard");

  // Tier 2: Cascading Fieldset Lock
  const [locked, setLocked] = useState(false);
  const [polarity, setPolarity] = useState("device");

  // Tier 3 & 4: Interactive Tier Selector + Summary
  const [plan, setPlan] = useState<keyof typeof PLAN_SUMMARY>("studio");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Spring-Animated Radio Group</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Selection dot scales in with Utsuri&apos;s spring curve (<code>--ut-ease-spring</code>) and roving
            arrow-key navigation.
          </p>
        </div>

        <RadioGroup
          value={density}
          onValueChange={setDensity}
          aria-label="Density preference"
          options={[
            { value: "compact", label: "Compact — High-density operational tables" },
            { value: "standard", label: "Standard — Default balanced rhythm" },
            { value: "relaxed", label: "Relaxed — Long-form editorial reading" },
          ]}
        />
        <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
          Selected: {density}
        </output>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h3 className="ut-display site-example-title">
              Cascading <code>Fieldset</code> Lock
            </h3>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "var(--ut-type-label)" }}>
            <Switch checked={locked} onCheckedChange={setLocked} aria-label="Lock polarity radio group" />
            <span>Lock</span>
          </label>
        </div>

        <Fieldset disabled={locked}>
          <RadioGroup
            value={polarity}
            onValueChange={setPolarity}
            aria-label="Color polarity"
            options={[
              { value: "device", label: "Device (prefers-color-scheme)" },
              { value: "dark", label: "Dark (Gruvbox Medium Dark)" },
              { value: "light", label: "Light (Rosé Pine Dawn)" },
            ]}
          />
        </Fieldset>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
        <div>
          <h3 className="ut-display site-example-title">Live Summary Panel + Confirmation Action</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Pairs <code>RadioGroup</code> with a live summary callout and inline feedback on submit.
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
          <RadioGroup
            value={plan}
            onValueChange={(value) => {
              if (value === "starter" || value === "studio" || value === "enterprise") setPlan(value);
            }}
            aria-label="Workspace plan"
            options={[
              { value: "starter", label: "Starter ($0 / mo)" },
              { value: "studio", label: "Studio ($24 / mo · Recommended)" },
              { value: "enterprise", label: "Enterprise (Custom)" },
            ]}
          />

          <div className="ut-callout" data-tone="accent">
            <strong>
              {plan.toUpperCase()} · {PLAN_SUMMARY[plan].price}
            </strong>
            <span className="ut-muted">{PLAN_SUMMARY[plan].detail}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="primary"
              onClick={() => save.report(`Plan changed to ${plan} (${PLAN_SUMMARY[plan].price}).`)}
            >
              Confirm Plan
            </Button>
          </div>
          {save.feedback}
        </div>
      </section>
    </div>
  );
}
