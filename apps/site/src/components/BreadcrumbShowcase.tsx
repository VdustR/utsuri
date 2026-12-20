import { sitePath } from "../lib/sitePath";
import React, { useState } from "react";
import { useActionFeedback, CopyButton, Breadcrumb, Button } from "utsuri";

const SAMPLE_PATH = ["Workspace", "Packages", "packages/utsuri/src/optics", "src", "safe-triangle.ts"];

export function BreadcrumbShowcase() {
  const release = useActionFeedback();

  // Tier 2 & 3: Interactive simulated directory navigator
  const [depth, setDepth] = useState(SAMPLE_PATH.length);

  const visibleSegments = SAMPLE_PATH.slice(0, depth);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Semantic Hierarchy Trail
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Uses <code>&lt;nav aria-label=&quot;Breadcrumb&quot;&gt;</code> with{" "}
            <code>aria-current=&quot;page&quot;</code> on the terminal segment. This exact component powers
            Utsuri&apos;s doc headers.
          </p>
        </div>

        <Breadcrumb
          items={[
            { label: "Home", href: sitePath("/") },
            { label: "Components", href: sitePath("/components") },
            { label: "Navigation", href: sitePath("/components/navigation") },
            { label: "Breadcrumb" },
          ]}
        />
      </section>

      {/* Tier 2 & 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 2 &amp; 3 · Interactive Path Depth</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Simulated Repository File Explorer
            </h3>
            <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
              Step up or drill down to see how the active trail updates cleanly without layout jitter.
            </p>
          </div>
          <div className="site-row" style={{ gap: 6 }}>
            <Button variant="ghost" disabled={depth <= 1} onClick={() => setDepth((d) => Math.max(1, d - 1))}>
              Up One Level
            </Button>
            <Button
              disabled={depth >= SAMPLE_PATH.length}
              onClick={() => setDepth((d) => Math.min(SAMPLE_PATH.length, d + 1))}
            >
              Drill Down
            </Button>
          </div>
        </div>

        <div
          style={{
            padding: "12px 14px",
            borderRadius: "var(--ut-radius-sm)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface-sunken)",
          }}
        >
          <Breadcrumb
            aria-label="Repository path"
            items={visibleSegments.map((label, idx) => ({
              label,
              onClick: idx < visibleSegments.length - 1 ? () => setDepth(idx + 1) : undefined,
            }))}
          />
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Page Header Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Breadcrumb + Status Badge + Primary Actions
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
            gap: 10,
          }}
        >
          <Breadcrumb
            items={[
              { label: "Utsuri", href: sitePath("/") },
              { label: "Private Org", disabled: true },
              { label: "Releases", href: sitePath("/components") },
              { label: "v0.1.0-alpha" },
            ]}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h4 className="ut-display" style={{ fontSize: "1.15rem", margin: 0 }}>
                Release v0.1.0-alpha
              </h4>
              <span className="ut-badge" data-tone="success">
                Verified
              </span>
            </div>
            <div className="site-row" style={{ gap: 8 }}>
              <CopyButton label="Copy Link" value={() => window.location.href} />
              <Button variant="primary" onClick={() => release.report("Published v0.1.0-alpha notes.")}>
                Publish Notes
              </Button>
            </div>
          </div>
        </div>
        {release.feedback}
      </section>
    </div>
  );
}
