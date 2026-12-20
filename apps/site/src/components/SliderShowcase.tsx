import React, { useState } from "react";
import { useActionFeedback, Button, Fieldset, Slider, Switch } from "utsuri";

export function SliderShowcase() {
  const save = useActionFeedback();

  // Tier 2: Stepped & Disabled
  const [locked, setLocked] = useState(false);

  // Tier 3 & 4: Live Multi-Slider Surface Studio
  const [blur, setBlur] = useState(12);
  const [borderMix, setBorderMix] = useState(28);
  const [pad, setPad] = useState(18);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Continuous Range Slider
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Full keyboard support (<code>ArrowLeft</code> / <code>ArrowRight</code> / <code>Home</code> /{" "}
            <code>End</code>) with tabular value readout.
          </p>
        </div>

        <Slider label="Specular Rim Opacity" defaultValue={64} />
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 2 · Stepped &amp; Locked</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Discrete Step Increments + <code>Fieldset</code>
            </h3>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "0.84rem" }}>
            <Switch checked={locked} onCheckedChange={setLocked} aria-label="Lock slider" />
            <span>Lock</span>
          </label>
        </div>

        <Fieldset disabled={locked}>
          <Slider label="Corner Radius (step 4px)" defaultValue={12} min={0} max={24} step={4} />
        </Fieldset>
      </section>

      {/* Tier 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 540 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 &amp; 4 · Live Optical Surface Studio
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Multi-Slider Controls Driving Live Geometry
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Adjust corner radius, border emphasis, and inner padding in real time, then save or reset.
          </p>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            display: "grid",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Slider
              label="Corner Radius (px)"
              value={blur}
              onValueChange={setBlur}
              min={0}
              max={24}
              step={2}
            />
            <Slider
              label="Border Accent Mix (%)"
              value={borderMix}
              onValueChange={setBorderMix}
              min={0}
              max={100}
              step={4}
            />
            <Slider
              label="Container Padding (px)"
              value={pad}
              onValueChange={setPad}
              min={8}
              max={32}
              step={2}
            />
          </div>

          <div
            style={{
              padding: pad,
              borderRadius: blur,
              border: `1px solid color-mix(in oklch, var(--ut-accent) ${borderMix}%, var(--ut-border))`,
              background: "var(--ut-surface-raised)",
              transition: "padding 140ms var(--ut-ease-out), border-radius 140ms var(--ut-ease-out)",
            }}
          >
            <strong className="ut-display">Live Preview Frame</strong>
            <p className="ut-mono ut-muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
              radius: {blur}px · accent-mix: {borderMix}% · padding: {pad}px
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              variant="ghost"
              onClick={() => {
                setBlur(12);
                setBorderMix(28);
                setPad(18);
              }}
            >
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                save.report(`Saved recipe with ${blur}px radius, ${borderMix}% mix and ${pad}px padding.`)
              }
            >
              Save Recipe
            </Button>
          </div>
        </div>
        {save.feedback}
      </section>
    </div>
  );
}
