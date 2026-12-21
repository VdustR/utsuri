import React, { useState } from "react";
import { Button, ColorPicker, CopyButton } from "utsuri";

import { contrastInk, hexToRgb } from "utsuri/tokens";

const BUILTIN_SWATCHES = ["#458588", "#3a94c5", "#1e66f5", "#7aa2f7", "#268bd2", "#b57614", "#cc241d"];

export function ColorPickerShowcase() {
  // Tier 1
  const [accent, setAccent] = useState("#458588");

  // Tier 2 & 3: Dual-Polarity Accent Pair
  const [darkAccent, setDarkAccent] = useState("#83a598");
  const [lightAccent, setLightAccent] = useState("#3a94c5");

  const snippet = `:root {\n  --ut-accent-primary: ${accent};\n  --ut-accent-dark: ${darkAccent};\n  --ut-accent-light: ${lightAccent};\n}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 340 }}>
        <div>
          <h3 className="ut-display site-example-title">OKLCH 3-Axis Color Picker</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Click the swatch to open the interactive Lightness / Chroma / Hue popover, or edit the hex value
            directly.
          </p>
        </div>

        <ColorPicker
          label="Accent Anchor"
          meta="Ansi 4"
          value={accent}
          onValueChange={setAccent}
          presets={BUILTIN_SWATCHES}
        />
        <output className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
          Selected: {accent}
        </output>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 560 }}>
        <div>
          <h3 className="ut-display site-example-title">Dark &amp; Light Anchor Comparison</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Each preview uses black or white text, whichever has higher contrast on your chosen color.
          </p>
        </div>

        <div className="site-grid">
          <div
            style={{
              padding: 14,
              borderRadius: "var(--ut-radius-md)",
              border: "1px solid #504945",
              background: "#282828",
              color: "#ebdbb2",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              ["--ut-canvas" as string]: "#1d2021",
              ["--ut-text" as string]: "#ebdbb2",
              ["--ut-text-muted" as string]: "#d5c4a1",
              ["--ut-text-subtle" as string]: "#a89984",
              ["--ut-surface-sunken" as string]: "#1d2021",
              ["--ut-border-strong" as string]: "#504945",
            }}
          >
            <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)", color: "#d5c4a1" }}>
              DARK SURFACE (#282828)
            </span>
            <ColorPicker
              label="Dark Accent"
              meta="Gruvbox"
              value={darkAccent}
              onValueChange={setDarkAccent}
              presets={["#83a598", "#8ec07c", "#fabd2f", "#fb4934"]}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: 6,
                  background: darkAccent,
                  color: contrastInk(hexToRgb(darkAccent)!),
                  fontSize: "var(--ut-type-caption)",
                  fontWeight: 600,
                }}
              >
                Dark CTA Preview
              </span>
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: "var(--ut-radius-md)",
              border: "1px solid #d3c6aa",
              background: "#fdf6e3",
              color: "#5c6a72",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              ["--ut-canvas" as string]: "#fdf6e3",
              ["--ut-text" as string]: "#3c474d",
              ["--ut-text-muted" as string]: "#5c6a72",
              ["--ut-text-subtle" as string]: "#708089",
              ["--ut-surface-sunken" as string]: "#f4f0d9",
              ["--ut-border-strong" as string]: "#c5b99d",
            }}
          >
            <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)", color: "#5c6a72" }}>
              LIGHT SURFACE (#FDF6E3)
            </span>
            <ColorPicker
              label="Light Accent"
              meta="Everforest"
              value={lightAccent}
              onValueChange={setLightAccent}
              presets={["#3a94c5", "#8da101", "#dfa000", "#f85552"]}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: 6,
                  background: lightAccent,
                  color: contrastInk(hexToRgb(lightAccent)!),
                  fontSize: "var(--ut-type-caption)",
                  fontWeight: 600,
                }}
              >
                Light CTA Preview
              </span>
            </div>
          </div>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 560 }}>
        <div>
          <h3 className="ut-display site-example-title">Generated CSS Custom Properties + Copy Action</h3>
        </div>

        <pre className="ut-code-block" style={{ margin: 0 }}>
          <code>{snippet}</code>
        </pre>

        <div className="site-row">
          <CopyButton label="Copy Token Snippet" value={snippet} variant="primary" />
          <Button
            variant="ghost"
            onClick={() => {
              setAccent("#458588");
              setDarkAccent("#83a598");
              setLightAccent("#3a94c5");
            }}
          >
            Reset Defaults
          </Button>
        </div>
      </section>
    </div>
  );
}
