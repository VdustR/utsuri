import React, { useState } from "react";
import { useActionFeedback, Button, Card, DropdownMenu, Icon, Progress, Sparkline } from "utsuri";

const TRAFFIC_DATA = [14, 18, 16, 22, 26, 24, 31, 29, 36, 33, 41, 39];

export function CardShowcase() {
  const cluster = useActionFeedback();
  const build = useActionFeedback();
  const [pinned, setPinned] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Ambient Surface (Affordance Honesty)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            <code>Card</code> attaches <code>ambient</code> optics: gentle Studio Specular grazing rim on
            hover, soft decay on leave, and <strong>never</strong> click ripples.
          </p>
        </div>

        <div className="site-grid">
          <Card>
            <strong className="ut-display">Ambient Card</strong>
            <p className="ut-muted" style={{ marginTop: 6, fontSize: "0.86rem" }}>
              Hover to feel the subtle top-edge light without distracting glow or scale jumps.
            </p>
          </Card>
          <Card>
            <strong className="ut-display">Static Information</strong>
            <p className="ut-muted" style={{ marginTop: 6, fontSize: "0.86rem" }}>
              Clicking static containers produces zero ripple because they are not interactive triggers.
            </p>
          </Card>
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Concentric Geometry</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            <code>.ut-concentric</code> Nested Frame
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Outer radius automatically equals <code>inner radius + padding + border</code> so nested corners
            stay optically parallel.
          </p>
        </div>

        <div
          className="ut-concentric"
          data-bordered=""
          style={{ background: "var(--ut-surface-sunken)", maxWidth: 460 }}
        >
          <div
            style={{
              padding: 14,
              borderRadius: "var(--ut-radius-sm)",
              background: "var(--ut-surface-raised)",
            }}
          >
            <strong className="ut-display">Nested Optical Well</strong>
            <p className="ut-muted" style={{ marginTop: 4, fontSize: "0.85rem" }}>
              Zero manual radius math — Utsuri computes outer curvature directly in CSS.
            </p>
          </div>
        </div>
      </section>

      {/* Tier 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 &amp; 4 · Action &amp; Telemetry Cards
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Header Actions + Sparkline + Progress Composition
          </h3>
        </div>

        <div className="site-grid">
          <Card>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}
              >
                <div>
                  <span className="ut-badge" data-tone="success">
                    Healthy
                  </span>
                  <h4 className="ut-display" style={{ fontSize: "1rem", marginTop: 6 }}>
                    Edge Optics Cluster
                  </h4>
                </div>
                <DropdownMenu
                  trigger={<Icon name="dots-three" size="sm" />}
                  triggerClassName="ut-icon-btn"
                  triggerAriaLabel="Cluster actions"
                  items={[
                    {
                      id: "pin",
                      label: pinned ? "Unpin Card" : "Pin to Overview",
                      onSelect: () => setPinned((p) => !p),
                    },
                    {
                      id: "export",
                      label: "Export Telemetry",
                      onSelect: () => cluster.report("Demo telemetry export prepared."),
                    },
                  ]}
                />
              </div>
              <Sparkline data={TRAFFIC_DATA} tone="accent" width={260} height={54} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="ut-mono ut-muted" style={{ fontSize: "0.78rem" }}>
                  {pinned ? "Pinned" : "ap-northeast-1"}
                </span>
                <Button
                  variant="ghost"
                  onClick={() => cluster.report("Cluster metrics opened in this demo.")}
                >
                  Inspect
                </Button>
              </div>
              {cluster.feedback}
            </div>
          </Card>

          <Card>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong className="ut-display">Static Site Quota</strong>
                <span className="ut-mono ut-muted" style={{ fontSize: "0.78rem" }}>
                  38 / 50 pages
                </span>
              </div>
              <Progress label="Build Storage" value={76} />
              <p className="ut-muted" style={{ fontSize: "0.82rem" }}>
                Load the shared stylesheet once at the app boundary.
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button variant="primary" onClick={() => build.report("Static route rebuild queued.")}>
                  Trigger Rebuild
                </Button>
              </div>
              {build.feedback}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
