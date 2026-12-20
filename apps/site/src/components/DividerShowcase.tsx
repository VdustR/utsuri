import React from "react";
import { Button, Divider, Icon } from "utsuri";

export function DividerShowcase() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Horizontal Styles */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Horizontal Variants
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Solid, Dashed &amp; Optical Fade Hairlines
          </h3>
        </div>
        <div className="ut-card" style={{ background: "var(--ut-canvas)" }}>
          <div className="ut-muted" style={{ fontSize: "0.84rem" }}>
            Solid hairline (default)
          </div>
          <Divider />
          <div className="ut-muted" style={{ fontSize: "0.84rem" }}>
            Dashed hairline (<code>variant="dashed"</code>)
          </div>
          <Divider variant="dashed" />
          <div className="ut-muted" style={{ fontSize: "0.84rem" }}>
            Optical fade-to-edge (<code>variant="fade"</code>)
          </div>
          <Divider variant="fade" />
        </div>
      </section>

      {/* Tier 2: Labeled Dividers */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2 · Labeled Sections
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Center, Start &amp; End Aligned Section Dividers
          </h3>
        </div>
        <div className="ut-card" style={{ background: "var(--ut-canvas)" }}>
          <Divider label="Or continue with" />
          <Divider label="Optical Tokens" align="start" variant="dashed" />
          <Divider label="End of thread" align="end" variant="fade" />
        </div>
      </section>

      {/* Tier 3: Vertical Inline & Toolbar Separators */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 · Vertical Orientation
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Inline Toolbar &amp; Metadata Separators
          </h3>
        </div>
        <div
          className="ut-card"
          style={{
            background: "var(--ut-canvas)",
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <Button variant="ghost">
            <Icon name="copy" size="sm" /> Copy
          </Button>
          <Divider orientation="vertical" />
          <Button variant="ghost">
            <Icon name="download-simple" size="sm" /> Export
          </Button>
          <Divider orientation="vertical" variant="dashed" />
          <span className="ut-mono ut-muted" style={{ fontSize: "0.78rem" }}>
            OKLCH · WCAG ≥ 4.5:1
          </span>
          <Divider orientation="vertical" variant="fade" />
          <span className="ut-badge" data-tone="success">
            Ready
          </span>
        </div>
      </section>
    </div>
  );
}
