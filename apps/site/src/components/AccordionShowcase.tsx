import React, { useState } from "react";
import { Accordion, Button, ColorPicker, Icon, Slider, Switch } from "utsuri";

export function AccordionShowcase() {
  const [controlled, setControlled] = useState<string[]>(["optics"]);
  const [specularOn, setSpecularOn] = useState(true);
  const [accentHex, setAccentHex] = useState("#458588");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Minimal Single-Open */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Single-Open Disclosure Accordion
          </h3>
        </div>
        <Accordion
          aria-label="Architecture FAQ"
          defaultValue={["arch"]}
          items={[
            {
              value: "arch",
              title: "How do I start with Utsuri?",
              content: "Import components from utsuri and load utsuri/styles.css once in the app shell.",
            },
            {
              value: "oklch",
              title: "How is WCAG >= 4.5:1 guaranteed?",
              content:
                "Every preset and imported .itermcolors palette runs through our perceptual OKLCH contrast solver.",
            },
          ]}
        />
      </section>

      {/* Tier 2: Multi-Open, Flush Variant & Disabled Item */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2 · Flush Variant, Multiple &amp; Disabled
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Borderless Editorial FAQ + Multi-Expand + Disabled Item
          </h3>
        </div>
        <Accordion
          aria-label="Editorial FAQ"
          variant="flush"
          multiple
          defaultValue={["a", "b"]}
          items={[
            {
              value: "a",
              title: "Can React mount inside Shadow DOM?",
              content:
                "Yes — adoptStyles(shadowRoot) shares one Constructable Stylesheet and tokens pierce Shadow DOM via inheritance.",
            },
            {
              value: "b",
              title: "Does it respect prefers-reduced-motion?",
              content:
                "All FLIP glides, icon swaps, and radial View Transitions degrade to instant updates under reduced motion.",
            },
            {
              value: "c",
              title: "Enterprise SSO Policy (Locked)",
              badge: "Disabled",
              disabled: true,
              content: "Locked by workspace policy.",
            },
          ]}
        />
      </section>

      {/* Tier 3 & 4: Controlled Inspector Accordion with Nested Controls */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 3 &amp; 4 · Controlled &amp; Nested Controls
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Inspector Panel with Expand All / Collapse All + Live Switch, Slider &amp; OKLCH ColorPicker
            </h3>
          </div>
          <div className="site-row" style={{ gap: 8 }}>
            <Button onClick={() => setControlled(["optics", "palette"])}>Expand All</Button>
            <Button variant="ghost" onClick={() => setControlled([])}>
              Collapse All
            </Button>
          </div>
        </div>

        <Accordion
          aria-label="Inspector settings"
          multiple
          value={controlled}
          onValueChange={setControlled}
          items={[
            {
              value: "optics",
              title: "Studio Specular Optics",
              icon: <Icon name="sparkle" size="sm" />,
              badge: specularOn ? "Active" : "Off",
              content: (
                <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingTop: 6 }}>
                  <label className="site-row" style={{ justifyContent: "space-between" }}>
                    <span>Enable WebGL2 local-slot specular</span>
                    <Switch
                      aria-label="Toggle specular"
                      checked={specularOn}
                      onCheckedChange={setSpecularOn}
                    />
                  </label>
                  <Slider label="Specular Rim Intensity" defaultValue={72} disabled={!specularOn} />
                </div>
              ),
            },
            {
              value: "palette",
              title: "Accent Anchor Override",
              icon: <Icon name="palette" size="sm" />,
              badge: accentHex.toUpperCase(),
              content: (
                <div style={{ paddingTop: 6, maxWidth: 280 }}>
                  <ColorPicker
                    label="Accent Color"
                    meta="Ansi 4"
                    value={accentHex}
                    onValueChange={setAccentHex}
                    presets={["#458588", "#3a94c5", "#1e66f5", "#7aa2f7"]}
                  />
                </div>
              ),
            },
          ]}
        />
      </section>
    </div>
  );
}
